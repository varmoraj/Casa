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
let inspirationImages=[],inspirationVideos=[],activeMedia="images",activeCategory="ALL",imageCategories={},videoCategories={};
const categoryLabels=["ALL","Beds","Sofas","Tables","Chairs","Wardrobes","TV Units","Cabinets & Storage","Dining Furniture","Office Furniture","Bedroom Furniture","Living Room Furniture","Other"];
const lightbox=document.querySelector("#inspiration-lightbox");
const lightboxImg=lightbox.querySelector("img");
lightbox.querySelector("button").addEventListener("click",()=>lightbox.classList.remove("open"));
lightbox.addEventListener("click",event=>{if(event.target===lightbox)lightbox.classList.remove("open");});
document.addEventListener("keydown",event=>{if(event.key==="Escape")lightbox.classList.remove("open");});
function setupInspirationSwitch(){
 const capsule=document.querySelector(".inspiration-switch");
 const links=[...capsule.querySelectorAll("[data-inspiration-target]")];
 links.forEach(link=>link.addEventListener("click",event=>{event.preventDefault();activeMedia=link.dataset.inspirationTarget;links.forEach(item=>item.classList.toggle("is-active",item===link));document.querySelector(activeMedia==="images"?"#inspiration-images":"#inspiration-videos").scrollIntoView({behavior:"smooth",block:"start"});renderInspirationCategories();}));
}
function updateInspirationTotals(){const imageTotal=document.querySelector("#inspiration-image-total"),videoTotal=document.querySelector("#inspiration-video-total");if(imageTotal)imageTotal.textContent=inspirationImages.length;if(videoTotal)videoTotal.textContent=inspirationVideos.length;}
function renderInspirationCategories(){
 const host=document.querySelector("#inspiration-category-filters");if(!host)return;
 host.replaceChildren();
 categoryLabels.forEach(label=>{const button=document.createElement("button");button.type="button";button.className="category-filter"+(label===activeCategory?" is-active":"");const source=activeMedia==="images"?inspirationImages:inspirationVideos;const categoryCount=label==="ALL"?source.length:source.filter(file=>{if(activeMedia==="images")return (imageCategories[file.name]?.categories||[]).includes(label);const thumb=file.name.replace(/^\d{3}\s+/,"").replace(/\.[^.]+$/,"")+".webp";return (videoCategories[thumb]?.categories||[]).includes(label);}).length;button.dataset.category=label;button.textContent=label+" ("+categoryCount+")";button.addEventListener("click",()=>{activeCategory=label;renderInspirationCategories();if(activeMedia==="images")renderInspirationImages();else renderInspirationVideos();});host.appendChild(button);});
}
function renderInspirationImages(){
 gallery.replaceChildren();
 const visible=activeCategory==="ALL"?inspirationImages:inspirationImages.filter(file=>(imageCategories[file.name]?.categories||[]).includes(activeCategory));
 count.textContent=visible.length+" DESIGN REFERENCES";
 if(!visible.length){gallery.innerHTML='<p class="inspiration-empty">No images in this category yet.</p>';return;}
 visible.forEach(file=>{const button=document.createElement("button");button.type="button";button.className="inspiration-card";const serial=document.createElement("span");serial.className="media-serial";serial.textContent=(file.name.match(/^([0-9]{3}) /)||[])[1]||String(inspirationImages.indexOf(file)+1).padStart(3,"0");const img=document.createElement("img");img.src=file.download_url;img.alt=file.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");img.loading="lazy";img.decoding="async";button.append(serial,img);button.addEventListener("click",()=>{lightboxImg.src=file.download_url;lightboxImg.alt=img.alt;lightbox.classList.add("open");});gallery.appendChild(button);});
}
function renderInspirationVideos(){
 const grid=document.querySelector("#inspiration-video-grid"),counter=document.querySelector("#inspiration-video-count");grid.replaceChildren();
 const visible=activeCategory==="ALL"?inspirationVideos:inspirationVideos.filter(file=>{const thumb=file.name.replace(/^\d{3}\s+/,"").replace(/\.[^.]+$/,"")+".webp";return (videoCategories[thumb]?.categories||[]).includes(activeCategory);});
 counter.textContent=visible.length+" VIDEOS";
 if(!visible.length){grid.innerHTML='<p class="inspiration-empty">No videos in this category yet.</p>';return;}
 visible.forEach((file,index)=>{const card=document.createElement("article");card.className="inspiration-video-card";const serial=document.createElement("span");serial.className="media-serial";serial.textContent=(file.name.match(/^([0-9]{3}) /)||[])[1]||String(inspirationVideos.indexOf(file)+1).padStart(3,"0");const player=document.createElement("video");player.controls=true;player.playsInline=true;player.preload="metadata";player.poster="https://raw.githubusercontent.com/"+OWNER+"/"+REPO+"/main/inspiration-video-thumbnails/"+encodeURIComponent(file.name.replace(/^\d{3}\s+/,"").replace(/\.[^.]+$/,""))+".webp";player.src=file.download_url;player.setAttribute("aria-label",file.name);const title=document.createElement("p");title.className="video-title";title.textContent=file.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");player.addEventListener("play",()=>grid.querySelectorAll("video").forEach(other=>{if(other!==player)other.pause();}));card.append(serial,player);grid.appendChild(card);});
}
async function loadInspirationImages(){
 try{inspirationImages=(await listFiles("inspiration-media")).filter(file=>/\.(jpe?g|png|webp|gif|avif)$/i.test(file.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));const response=await fetch("data/inspiration-categories.json",{cache:"no-store"});if(response.ok){const data=await response.json();imageCategories=data.images||{};}updateInspirationTotals();renderInspirationCategories();renderInspirationImages();}
 catch(error){gallery.innerHTML='<p class="inspiration-empty">Could not load the inspiration-media folder. Please check the GitHub folder.</p>';count.textContent="DESIGN REFERENCES";}
}
async function loadInspirationVideos(){
 try{inspirationVideos=(await listFiles("inspiration-videos")).filter(file=>/\.(mp4|webm|ogg|mov)$/i.test(file.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));const response=await fetch("data/inspiration-video-categories.json",{cache:"no-store"});if(response.ok){const data=await response.json();videoCategories=data.images||{};}updateInspirationTotals();renderInspirationCategories();renderInspirationVideos();}
 catch(error){const grid=document.querySelector("#inspiration-video-grid");grid.innerHTML='<p class="inspiration-empty">Could not load the inspiration-videos folder. Please check the GitHub folder.</p>';}
}
setupInspirationSwitch();
loadInspirationImages();loadInspirationVideos();
