const globe = Globe()(document.getElementById("globeViz"))

.globeImageUrl("//unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
.bumpImageUrl("//unpkg.com/three-globe/example/img/earth-topology.png")
.backgroundImageUrl("//unpkg.com/three-globe/example/img/night-sky.png")

globe.controls().autoRotate = true
globe.controls().autoRotateSpeed = 0.05   // slower rotation



// LIGHTING

const ambient = new THREE.AmbientLight(0x888888)
globe.scene().add(ambient)

const sun = new THREE.DirectionalLight(0xffffff,1)
globe.scene().add(sun)

function updateSun(){

const d = new Date()

const hours = d.getUTCHours() + d.getUTCMinutes()/60

const angle = hours/24*Math.PI*2

sun.position.set(Math.cos(angle)*200,0,Math.sin(angle)*200)

}

updateSun()
setInterval(updateSun,60000)



// STARFIELD

const starGeometry = new THREE.BufferGeometry()

const starVertices = []

for(let i=0;i<12000;i++){

starVertices.push(
(Math.random()-0.5)*2000,
(Math.random()-0.5)*2000,
(Math.random()-0.5)*2000
)

}

starGeometry.setAttribute(
"position",
new THREE.Float32BufferAttribute(starVertices,3)
)

const starMaterial = new THREE.PointsMaterial({color:0xffffff})

const stars = new THREE.Points(starGeometry,starMaterial)

globe.scene().add(stars)



// CLOUDS

const loader = new THREE.TextureLoader()

const cloudTexture = loader.load(
"https://raw.githubusercontent.com/turban/webgl-earth/master/images/fair_clouds_4k.png"
)

const cloudGeo = new THREE.SphereGeometry(100.8,64,64)

const cloudMat = new THREE.MeshPhongMaterial({
map:cloudTexture,
transparent:true,
opacity:0.5
})

const clouds = new THREE.Mesh(cloudGeo,cloudMat)

globe.scene().add(clouds)

function animateClouds(){

clouds.rotation.y += 0.0002

requestAnimationFrame(animateClouds)

}

animateClouds()



// MOON

const moonTexture = loader.load(
"https://threejs.org/examples/textures/planets/moon_1024.jpg"
)

const moonGeo = new THREE.SphereGeometry(3,32,32)

const moonMat = new THREE.MeshStandardMaterial({map:moonTexture})

const moon = new THREE.Mesh(moonGeo,moonMat)

moon.position.set(200,0,0)

globe.scene().add(moon)

function animateMoon(){

const t = Date.now()*0.00005

moon.position.x = Math.cos(t)*200
moon.position.z = Math.sin(t)*200

requestAnimationFrame(animateMoon)

}

animateMoon()



// METEORS

function meteor(){

const geo = new THREE.SphereGeometry(0.4,8,8)

const mat = new THREE.MeshBasicMaterial({color:0xffff00})

const m = new THREE.Mesh(geo,mat)

m.position.set(
(Math.random()-0.5)*400,
(Math.random()-0.5)*400,
(Math.random()-0.5)*400
)

globe.scene().add(m)

setTimeout(()=>{
globe.scene().remove(m)
},1200)

}

setInterval(meteor,3000)



// REALISTIC SATELLITE NAMES

const satNames=[

"Hubble Telescope",
"Starlink-1420",
"Starlink-3102",
"NOAA-20",
"Terra",
"Aqua",
"Landsat-8",
"GPS-BIIR-2",
"Sentinel-2A",
"Sentinel-1B",
"Jason-3",
"Envisat",
"Galileo-FOC",
"INSAT-3D",
"Cartosat-2",
"Chandrayaan Orbiter",
"Kepler Telescope",
"TESS Observatory"

]

let satellites=[]
const trails = {};
// CREATE SATELLITES

function createSatellites(){

satNames.forEach(name=>{

satellites.push({

name:name,
lat:(Math.random()*180)-90,
lng:(Math.random()*360)-180,
alt:0.6   // higher altitude = easier clicking

})

})

renderSatellites()
createOrbits()

}

createSatellites()



// REAL ORBIT PATHS

function createOrbits(){

satellites.forEach((s,i)=>{

const radius = 120 + i*2

const curvePoints=[]

for(let a=0;a<=360;a+=3){

const rad=a*Math.PI/180

curvePoints.push(
new THREE.Vector3(
Math.cos(rad)*radius,
0,
Math.sin(rad)*radius
)
)

}

const curve=new THREE.CatmullRomCurve3(curvePoints)

const geometry=new THREE.BufferGeometry().setFromPoints(curve.getPoints(200))

const material=new THREE.LineBasicMaterial({
color:0x00ffff,
transparent:true,
opacity:0.35
})

const orbit=new THREE.Line(geometry,material)

globe.scene().add(orbit)

})

}

// RENDER SATELLITES

let rotationPaused=false

function renderSatellites(){

globe

.pointsData(satellites)

.pointAltitude("alt")

.pointRadius(1.2)

.pointColor(()=> "orange")

.onPointClick((sat)=>{

rotationPaused=!rotationPaused

globe.controls().autoRotate=!rotationPaused

document.getElementById("satelliteInfo").innerHTML=

"<b>"+sat.name+"</b><br>"+
"Latitude: "+sat.lat.toFixed(2)+"<br>"+
"Longitude: "+sat.lng.toFixed(2)

})


// SATELLITE LABELS

globe

.labelsData(satellites)
.labelLat(d=>d.lat)
.labelLng(d=>d.lng)
.labelText(d=>d.name)
.labelSize(1.5)
.labelColor(()=> "white")

}

renderSatellites()



// SATELLITE MOTION (SLOWER)
function animateSatellites(){

satellites.forEach((s,i)=>{

s.lng += 0.02
if(s.lng>180) s.lng=-180

// get satellite 3D position
const pos = globe.getCoords(s.lat, s.lng, s.alt)

// create trail if not exists
if(!trails[i]){

const geo = new THREE.BufferGeometry()
const mat = new THREE.LineBasicMaterial({
color:0xffaa00,
transparent:true,
opacity:0.6
})

const line = new THREE.Line(geo,mat)

trails[i] = { points:[], line:line }

globe.scene().add(line)

}

// store trail points
trails[i].points.push(new THREE.Vector3(pos.x,pos.y,pos.z))

if(trails[i].points.length>80){
trails[i].points.shift()
}

// update geometry
trails[i].line.geometry.setFromPoints(trails[i].points)

})

renderSatellites()

requestAnimationFrame(animateSatellites)

}



// LIVE ISS

const iss={name:"International Space Station",lat:0,lng:0,alt:0.7}

satellites.push(iss)


async function updateISS(){

try{

const r = await fetch("https://api.wheretheiss.at/v1/satellites/25544")
const d = await r.json()

iss.lat = d.latitude
iss.lng = d.longitude

const panel = document.getElementById("issStatus")

if(panel){
panel.innerHTML =
"Latitude: "+d.latitude.toFixed(2)+"°<br>"+
"Longitude: "+d.longitude.toFixed(2)+"°<br>"+
"Altitude: "+d.altitude.toFixed(2)+" km<br>"+
"Velocity: "+d.velocity.toFixed(0)+" km/h"
}

}catch(e){

document.getElementById("issStatus").innerHTML="ISS data unavailable"

}

}
async function updateISS(){

try{

const r = await fetch("https://api.wheretheiss.at/v1/satellites/25544")
const d = await r.json()

iss.lat = d.latitude
iss.lng = d.longitude

const panel = document.getElementById("issStatus")

if(panel){
panel.innerHTML =
"Latitude: "+d.latitude.toFixed(2)+"°<br>"+
"Longitude: "+d.longitude.toFixed(2)+"°<br>"+
"Altitude: "+d.altitude.toFixed(2)+" km<br>"+
"Velocity: "+d.velocity.toFixed(0)+" km/h"
}

}catch(e){

document.getElementById("issStatus").innerHTML="ISS data unavailable"

}

}
updateISS()
setInterval(updateISS,5000)