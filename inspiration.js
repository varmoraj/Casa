const OWNER="varmoraj",REPO="Casa";
document.querySelector("#year").textContent=new Date().getFullYear();
const menu=document.querySelector(".menu"),nav=document.querySelector("nav");
menu.addEventListener("click",()=>nav.classList.toggle("open"));
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
async function listFiles(folder){
 const response=await fetch("https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+folder,{headers:{Accept:"application/vnd.github+json"}});
 if(!response.ok)throw new Error(folder+" folder unavailable");
 return (await response.json()).filter(item=>item.type==="file");
}
const gallery=document.querySelector("#inspiration-gallery");
const count=document.querySelector("#inspiration-count");
const lightbox=document.querySelector("#inspiration-lightbox");
const lightboxImg=lightbox.querySelector("img");
lightbox.querySelector("button").addEventListener("click",()=>lightbox.classList.remove("open"));
lightbox.addEventListener("click",event=>{if(event.target===lightbox)lightbox.classList.remove("open");});
document.addEventListener("keydown",event=>{if(event.key==="Escape")lightbox.classList.remove("open");});
async function loadInspirationImages(){
 try{
  const files=(await listFiles("inspiration-media")).filter(file=>/\.(jpe?g|png|webp|gif|avif)$/i.test(file.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));
  gallery.replaceChildren();count.textContent=files.length+" DESIGN REFERENCES";
  if(!files.length){gallery.innerHTML='<p class="inspiration-empty">Your inspiration gallery is ready. Add image files to the inspiration-media folder in GitHub and they will appear here automatically.</p>';return;}
  files.forEach(file=>{
   const button=document.createElement("button");button.type="button";button.className="inspiration-card";
   const serial=document.createElement("span");serial.className="media-serial";serial.textContent=/^\d{3} /.test(file.name)?file.name.slice(0,3):String(files.indexOf(file)+1).padStart(3,"0");
   const img=document.createElement("img");img.src=file.download_url;img.alt=file.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");img.loading="lazy";img.decoding="async";
   button.append(serial,img);button.addEventListener("click",()=>{lightboxImg.src=file.download_url;lightboxImg.alt=img.alt;lightbox.classList.add("open");});gallery.appendChild(button);
  });
 }catch(error){gallery.innerHTML='<p class="inspiration-empty">Could not load the inspiration-media folder. Please check the GitHub folder.</p>';count.textContent="DESIGN REFERENCES";}
}
async function loadInspirationVideos(){
 const grid=document.querySelector("#inspiration-video-grid"),count=document.querySelector("#inspiration-video-count");
 try{
  const files=(await listFiles("inspiration-videos")).filter(file=>/\.(mp4|webm|ogg|mov)$/i.test(file.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));
  grid.replaceChildren();count.textContent=files.length+" VIDEOS";
  if(!files.length){grid.innerHTML='<p class="inspiration-empty">Add MP4, MOV or WebM files to the inspiration-videos folder. They will appear here automatically.</p>';return;}
  files.forEach((file,index)=>{const card=document.createElement("article");card.className="inspiration-video-card";const serial=document.createElement("span");serial.className="media-serial";serial.textContent=(file.name.match(/^([0-9]{3}) /)||[])[1]||String(index+1).padStart(3,"0");const player=document.createElement("video");player.controls=true;player.playsInline=true;player.preload="metadata";player.poster="https://raw.githubusercontent.com/"+OWNER+"/"+REPO+"/main/inspiration-video-thumbnails/"+encodeURIComponent(file.name.replace(/\\.[^.]+$/,""))+".webp";player.src=file.download_url;player.setAttribute("aria-label",file.name);const title=document.createElement("p");title.className="video-title";title.textContent=file.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");player.addEventListener("play",()=>grid.querySelectorAll("video").forEach(other=>{if(other!==player)other.pause();}));card.append(serial,player);grid.appendChild(card);});
 }catch(error){grid.innerHTML='<p class="inspiration-empty">Could not load the inspiration-videos folder. Please check the GitHub folder.</p>';count.textContent="INSPIRATION VIDEOS";}
}
loadInspirationImages();loadInspirationVideos();
