// Carga de ficheros estáticos relativos: compatible con GitHub Pages en subdirectorios.
'use strict';
(async()=>{
const paths = {
  "dataset": "datos/saldos-69767.json",
  "population": "datos/poblacion-68065.json",
  "provData": "datos/provincias-edad-nacimiento-69765.json",
  "capData": "datos/capitales-exterior-nacimiento-nacionalidad.json",
  "ageData": "datos/grupos-edad-quinquenales.json",
  "natData": "datos/interior-nacionalidad.json",
  "provNatData": "datos/provincias-edad-nacionalidad-69764.json",
  "capIntAgeData": "datos/capitales-interior-edad.json",
  "capExtAgeData": "datos/capitales-exterior-edad.json",
  "capExtAges": "datos/grupos-edad-exterior-capitales.json"
};
const geoPaths = {
  "m": "cartografia/municipios.json",
  "p": "cartografia/provincias.json",
  "r": "cartografia/ccaa.json",
  "c": "cartografia/comarcas.json",
  "cp": "cartografia/comarcas-por-provincia.json"
};
const $=id=>document.getElementById(id);
$('retry').onclick=()=>location.reload();
let completed=0; const total=Object.keys(paths).length+Object.keys(geoPaths).length+3;
$('loadProgress').max=total;
async function read(path){const res=await fetch(path);if(!res.ok)throw Error(path+' · HTTP '+res.status);const data=await res.json();$('loadProgress').value=++completed;$('loadMessage').textContent=`Cargando archivos: ${completed} de ${total}`;return data;}
try{
 if(location.protocol==='file:')throw Error('Esta edición debe abrirse desde GitHub Pages o un servidor HTTP local. Consulta README.md para iniciar el servidor con Python.');
 const [core,meta,geo,pop,flows]=await Promise.all([
 Promise.all(Object.entries(paths).map(async([k,p])=>[k,await read(p)])),
 read('cartografia/metadatos.json'),
 Promise.all(Object.entries(geoPaths).map(async([k,p])=>[k,await read(p)])),
 read('datos/poblacion-edad-nacimiento-68536.json'),read('datos/interior-nacimiento.json')]);
 const extra=Object.fromEntries(Object.keys(pop).map(k=>[k,[pop[k],flows[k]]]));
 window.ATLAS_DATA={...Object.fromEntries(core),geometrias:{...meta,shapes:Object.fromEntries(geo)},extraData:extra};
 $('loadMessage').textContent='Preparando el mapa…';
 $('atlas').hidden=false;
 await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='assets/atlas.js';script.onload=resolve;script.onerror=()=>reject(Error('No se pudo cargar el código del atlas.'));document.body.appendChild(script);});
 if(!document.querySelector('#map path.area'))throw Error('El mapa no se ha inicializado correctamente.');
 $('loading').hidden=true;
}catch(e){$('atlas').hidden=true;$('loadMessage').textContent='No se ha podido iniciar el atlas.';$('loadError').hidden=false;$('loadError').textContent=e.message;$('retry').hidden=false;}
})();
