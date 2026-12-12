const OWNER="varmoraj",REPO="Casa";
document.querySelector("#year").textContent=new Date().getFullYear();
const menu=document.querySelector(".menu"),nav=document.querySelector("nav");
menu.addEventListener("click",()=>nav.classList.toggle("open"));
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
async function loadManifest(path){const response=await fetch(path+"?v=1",{cache:"no-store"});if(!response.ok)throw new Error(path+" unavailable");const manifest=await response.json();return (manifest.files||[]).map(file=>({name:file.name,download_url:file.url}));}
const gallery=document.querySelector("#inspiration-gallery");
const count=document.querySelector("#inspiration-count");
let inspirationImages=[],inspirationVideos=[],activeMedia="images",activeCategory="ALL",imageCategories={},videoCategories={};
const categoryLabels=["ALL","Beds","Sofas","Tables","Chairs","Wardrobes","TV Units","Cabinets & Storage","Dining Furniture","Office Furniture","Bedroom Furniture","Living Room Furniture","Other"];
const lightbox=document.querySelector("#inspiration-lightbox");
const lightboxImg=lightbox.querySelector("img");
const lightboxMeta=lightbox.querySelector(".lightbox-meta");
const lightboxPrev=lightbox.querySelector(".lightbox-prev"),lightboxNext=lightbox.querySelector(".lightbox-next");
let lightboxItems=[],lightboxIndex=0,touchStartX=0,touchStartY=0;
function closeInspirationLightbox(){lightbox.classList.remove("open");document.body.style.overflow="";}
function showInspirationImage(index){
 if(!lightboxItems.length)return;
 lightboxIndex=(index+lightboxItems.length)%lightboxItems.length;
 const file=lightboxItems[lightboxIndex],cats=imageCategories[file.name]?.categories||[];
 const serial=(file.name.match(/^([0-9]{3})\\s+/)||[])[1]||String(inspirationImages.indexOf(file)+1).padStart(3,"0");
 lightboxImg.src=file.download_url;lightboxImg.alt=file.name;
 lightboxMeta.textContent="CASA INSPIRATION · "+serial+" · "+file.name+" · "+(cats[0]||"Uncategorized");
 lightbox.classList.add("open");document.body.style.overflow="hidden";
}
function moveInspirationImage(direction){showInspirationImage(lightboxIndex+direction);}
lightbox.querySelector(".lightbox-close").addEventListener("click",closeInspirationLightbox);
lightboxPrev.addEventListener("click",()=>moveInspirationImage(-1));
lightboxNext.addEventListener("click",()=>moveInspirationImage(1));
lightbox.addEventListener("click",event=>{if(event.target===lightbox)closeInspirationLightbox();});
lightbox.addEventListener("touchstart",event=>{if(!lightbox.classList.contains("open"))return;touchStartX=event.changedTouches[0].clientX;touchStartY=event.changedTouches[0].clientY;},{passive:true});
lightbox.addEventListener("touchend",event=>{if(!lightbox.classList.contains("open"))return;const dx=event.changedTouches[0].clientX-touchStartX,dy=event.changedTouches[0].clientY-touchStartY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2)moveInspirationImage(dx<0?1:-1);},{passive:true});
document.addEventListener("keydown",event=>{if(!lightbox.classList.contains("open"))return;if(event.key==="Escape")closeInspirationLightbox();if(event.key==="ArrowLeft")moveInspirationImage(-1);if(event.key==="ArrowRight")moveInspirationImage(1);});
function setupInspirationFloatingNav(){
 const floating=document.querySelector(".inspiration-float-nav");
 const sections=[document.querySelector("#inspiration-images"),document.querySelector("#inspiration-videos")];
 const links=[...floating.querySelectorAll("[data-inspiration-float]")];
 const setActive=target=>links.forEach(link=>link.classList.toggle("is-active",link.dataset.inspirationFloat===target));
 const syncMedia=target=>{
  if(activeMedia===target)return;
  activeMedia=target;
  document.querySelectorAll("[data-inspiration-target]").forEach(link=>link.classList.toggle("is-active",link.dataset.inspirationTarget===target));
  renderInspirationCategories();
  if(target==="images")renderInspirationImages();else renderInspirationVideos();
 };
 links.forEach(link=>link.addEventListener("click",event=>{
  event.preventDefault();
  const targetName=link.dataset.inspirationFloat;
  syncMedia(targetName);
  const target=document.getElementById(targetName==="images"?"inspiration-images":"inspiration-videos");
  target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  setActive(targetName);
 }));
 const visible=new Set();
 const visibilityObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);});
  floating.classList.toggle("is-hidden",visible.size===0);
 },{threshold:0,rootMargin:"-5% 0px -5% 0px"});
 sections.forEach(section=>visibilityObserver.observe(section));
 const activeObserver=new IntersectionObserver(entries=>{
  const current=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
  if(current){
   const target=current.target.id==="inspiration-images"?"images":"videos";
   setActive(target);
   syncMedia(target);
  }
 },{rootMargin:"-20% 0px -55% 0px",threshold:[0,.1,.25,.5]});
 sections.forEach(section=>activeObserver.observe(section));
}
function setupInspirationSwitch(){
 const capsule=document.querySelector(".inspiration-switch");
 const links=[...capsule.querySelectorAll("[data-inspiration-target]")];
 links.forEach(link=>link.addEventListener("click",event=>{event.preventDefault();activeMedia=link.dataset.inspirationTarget;links.forEach(item=>item.classList.toggle("is-active",item===link));document.querySelector(activeMedia==="images"?"#inspiration-images":"#inspiration-videos").scrollIntoView({behavior:"smooth",block:"start"});renderInspirationCategories();if(activeMedia==="images")renderInspirationImages();else renderInspirationVideos();}));
}
function updateInspirationTotals(){const imageTotal=document.querySelector("#inspiration-image-total"),videoTotal=document.querySelector("#inspiration-video-total");if(imageTotal)imageTotal.textContent=inspirationImages.length;if(videoTotal)videoTotal.textContent=inspirationVideos.length;const floatImages=document.querySelector("#float-inspiration-image-count"),floatVideos=document.querySelector("#float-inspiration-video-count");if(floatImages)floatImages.textContent=inspirationImages.length;if(floatVideos)floatVideos.textContent=inspirationVideos.length;}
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
 visible.forEach(file=>{
  const button=document.createElement("button");button.type="button";button.className="inspiration-card";
  const serial=document.createElement("span");serial.className="media-serial";
  serial.textContent=(file.name.match(/^([0-9]{3}) /)||[])[1]||String(inspirationImages.indexOf(file)+1).padStart(3,"0");
  const img=document.createElement("img");img.src=file.download_url;img.alt=file.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");img.loading="lazy";img.decoding="async";
  button.append(serial,img);
  button.addEventListener("click",()=>{lightboxItems=visible;showInspirationImage(lightboxItems.indexOf(file));});
  gallery.appendChild(button);
 });
}
function renderInspirationVideos(){
 const grid=document.querySelector("#inspiration-video-grid"),counter=document.querySelector("#inspiration-video-count");grid.replaceChildren();
 const visible=activeCategory==="ALL"?inspirationVideos:inspirationVideos.filter(file=>{const thumb=file.name.replace(/^\d{3}\s+/,"").replace(/\.[^.]+$/,"")+".webp";return (videoCategories[thumb]?.categories||[]).includes(activeCategory);});
 counter.textContent=visible.length+" VIDEOS";
 if(!visible.length){grid.innerHTML='<p class="inspiration-empty">No videos in this category yet.</p>';return;}
 visible.forEach((file,index)=>{const card=document.createElement("article");card.className="inspiration-video-card";const serial=document.createElement("span");serial.className="media-serial";serial.textContent=(file.name.match(/^([0-9]{3}) /)||[])[1]||String(inspirationVideos.indexOf(file)+1).padStart(3,"0");const player=document.createElement("video");player.controls=true;player.playsInline=true;player.preload="metadata";player.poster="https://raw.githubusercontent.com/"+OWNER+"/"+REPO+"/main/inspiration-video-thumbnails/"+encodeURIComponent(file.name.replace(/^\d{3}\s+/,"").replace(/\.[^.]+$/,""))+".webp";player.src=file.download_url;player.setAttribute("aria-label",file.name);const title=document.createElement("p");title.className="video-title";title.textContent=file.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");player.addEventListener("play",()=>grid.querySelectorAll("video").forEach(other=>{if(other!==player)other.pause();}));card.append(serial,player);grid.appendChild(card);});
}
async function loadInspirationImages(){
 try{inspirationImages=(await loadManifest("data/inspiration-media-manifest.json")).filter(file=>/\.(jpe?g|png|webp|gif|avif)$/i.test(file.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));const response=await fetch("data/inspiration-categories.json",{cache:"no-store"});if(response.ok){const data=await response.json();imageCategories=data.images||{};}updateInspirationTotals();renderInspirationCategories();renderInspirationImages();}
 catch(error){gallery.innerHTML='<p class="inspiration-empty">Could not load the inspiration-media folder. Please check the GitHub folder.</p>';count.textContent="DESIGN REFERENCES";}
}
async function loadInspirationVideos(){
 try{inspirationVideos=(await loadManifest("data/inspiration-videos-manifest.json")).filter(file=>/\.(mp4|webm|ogg|mov)$/i.test(file.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));const response=await fetch("data/inspiration-video-categories.json",{cache:"no-store"});if(response.ok){const data=await response.json();videoCategories=data.images||{};}updateInspirationTotals();renderInspirationCategories();renderInspirationVideos();}
 catch(error){const grid=document.querySelector("#inspiration-video-grid");grid.innerHTML='<p class="inspiration-empty">Could not load the inspiration-videos folder. Please check the GitHub folder.</p>';}
}
setupInspirationSwitch();setupInspirationFloatingNav();
loadInspirationImages();loadInspirationVideos();
