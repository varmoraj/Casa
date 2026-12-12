const OWNER="varmoraj",REPO="Casa",FOLDER="media";
const gallery=document.querySelector("#gallery"),message=document.querySelector("#message"),count=document.querySelector("#count"),box=document.querySelector("#lightbox"),boxImg=box.querySelector("img"),boxMeta=box.querySelector(".lightbox-meta");
let images=[],allImages=[],current=0,activeCategory="ALL",categoryData={};
document.querySelector("#year").textContent=new Date().getFullYear();
function renderContact(){
 const details=window.CASA_CONTACT;
 if(!details)return;
 const phones=document.querySelector("#contact-phones");
 phones.replaceChildren();
 details.phones.forEach(phone=>{
  const line=document.createElement("p");
  const call=document.createElement("a");call.href="tel:"+phone.replace(/[^+0-9]/g,"");call.textContent=phone;
  const wa=document.createElement("a");wa.href="https://wa.me/"+phone.replace(/\D/g,"");wa.textContent="WhatsApp ↗";wa.target="_blank";wa.rel="noopener";
  line.append(call,document.createTextNode(" · "),wa);phones.appendChild(line);
 });
 const email=document.querySelector("#contact-email");email.replaceChildren();const mail=document.createElement("a");mail.href="mailto:"+details.email;mail.textContent=details.email;email.appendChild(mail);
 const map=document.querySelector("#contact-map");map.href=details.map;
}
renderContact();
async function loadGallery(){
 try{
  const response=await fetch("data/media-manifest.json?v=1",{cache:"no-store"});
  if(!response.ok)throw new Error("media manifest unavailable");
  const manifest=await response.json();
  allImages=(manifest.files||[]).map(file=>({name:file.name,download_url:file.url}));
  try{const categoryResponse=await fetch("data/furniture-categories.json",{cache:"no-store"});if(categoryResponse.ok){const categoryJson=await categoryResponse.json();categoryData=categoryJson.images||{};}}catch(categoryError){console.warn("Furniture categories are not available yet.",categoryError);}
  renderCategoryFilters();
  applyCategoryFilter("ALL");
  const heroFrame=document.querySelector("#hero-image-frame");
  if(allImages.length&&heroFrame){const heroImg=document.createElement("img");heroImg.src=allImages[0].download_url;heroImg.alt="CASA furniture showcase";heroImg.fetchPriority="high";heroFrame.appendChild(heroImg);}
 }catch(e){gallery.innerHTML='<div class="loading">Create a folder named media in this repository and add your images.<br><br>No special filenames are needed.</div>';count.textContent="YOUR COLLECTION";}
}
function renderCategoryFilters(){
 const host=document.querySelector("#category-filters");if(!host)return;
 const labels=["ALL","Beds","Sofas","Tables","Chairs","Wardrobes","TV Units","Cabinets & Storage","Dining Furniture","Office Furniture","Bedroom Furniture","Living Room Furniture","Other"];
 host.replaceChildren();labels.forEach(label=>{const button=document.createElement("button");button.type="button";button.className="category-filter"+(label===activeCategory?" is-active":"");const categoryCount=label==="ALL"?allImages.length:allImages.filter(file=>(categoryData[file.name]?.categories||[]).includes(label)).length;button.dataset.category=label;button.textContent=label+" ("+categoryCount+")";button.addEventListener("click",()=>applyCategoryFilter(label));host.appendChild(button);});
}
function applyCategoryFilter(category){
 activeCategory=category;images=category==="ALL"?allImages:allImages.filter(file=>(categoryData[file.name]?.categories||[]).includes(category));
 const host=document.querySelector("#category-filters");if(host)host.querySelectorAll("button").forEach(button=>button.classList.toggle("is-active",button.dataset.category===category));
 gallery.replaceChildren();count.textContent=(category==="ALL"?allImages.length:images.length)+" "+(category==="ALL"?"IMAGES IN THE COLLECTION":category.toUpperCase()+" · "+images.length+" IMAGES");
 if(!images.length){gallery.innerHTML='<div class="loading">'+(category==="ALL"?"Your collection is ready for its first image.":"No photos in this category yet. New photos are categorized automatically.")+'</div>';return;}
 images.forEach((item,index)=>{const button=document.createElement("button");button.className="gallery-card";button.type="button";button.style.animationDelay=Math.min(index*55,550)+"ms";const serial=document.createElement("span");serial.className="media-serial";serial.textContent=/^\d{3} /.test(item.name)?item.name.slice(0,3):String(allImages.indexOf(item)+1).padStart(3,"0");const img=document.createElement("img");img.src=item.download_url;img.alt=item.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");img.loading="lazy";img.decoding="async";button.append(serial,img);button.addEventListener("click",()=>openImage(index));gallery.appendChild(button);});
 const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target);}})},{threshold:.08,rootMargin:"0px 0px 70px 0px"});gallery.querySelectorAll(".gallery-card").forEach((card,index)=>{card.style.transitionDelay=(index%6)*65+"ms";observer.observe(card);});
}
function openImage(i){current=i;boxImg.src=images[i].download_url;boxImg.alt=images[i].name;const serial=(images[i].name.match(/^([0-9]{3})\s+/)||[])[1]||String(i+1).padStart(3,"0");box.querySelector("small").textContent=serial+" / "+String(images.length).padStart(3,"0");const categories=categoryData[images[i].name]?.categories||[];boxMeta.textContent="CASA COLLECTION · "+images[i].name+" · "+(categories[0]||"Uncategorized");box.classList.add("open");document.body.style.overflow="hidden";}
function closeImage(){box.classList.remove("open");document.body.style.overflow="";}
function moveImage(d){openImage((current+d+images.length)%images.length);}
box.querySelector(".close").addEventListener("click",closeImage);box.querySelector(".prev").addEventListener("click",()=>moveImage(-1));box.querySelector(".next").addEventListener("click",()=>moveImage(1));box.addEventListener("click",e=>{if(e.target===box)closeImage();});
let collectionTouchX=0,collectionTouchY=0;
box.addEventListener("touchstart",e=>{if(!box.classList.contains("open"))return;collectionTouchX=e.changedTouches[0].clientX;collectionTouchY=e.changedTouches[0].clientY;},{passive:true});
box.addEventListener("touchend",e=>{if(!box.classList.contains("open"))return;const dx=e.changedTouches[0].clientX-collectionTouchX,dy=e.changedTouches[0].clientY-collectionTouchY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2)moveImage(dx<0?1:-1);},{passive:true});
document.addEventListener("keydown",e=>{if(!box.classList.contains("open"))return;if(e.key==="Escape")closeImage();if(e.key==="ArrowLeft")moveImage(-1);if(e.key==="ArrowRight")moveImage(1);});
const menu=document.querySelector(".menu"),nav=document.querySelector("nav");menu.addEventListener("click",()=>nav.classList.toggle("open"));nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
loadGallery();
// Subtle scroll progress accent
let progressTick=false;window.addEventListener("scroll",()=>{if(progressTick)return;progressTick=true;requestAnimationFrame(()=>{const max=document.documentElement.scrollHeight-window.innerHeight;document.documentElement.style.setProperty("--page-progress",max>0?String(window.scrollY/max):"0");progressTick=false;});},{passive:true});


// Load videos independently from the root-level videos folder.
async function loadVideos(){
 const videoGallery=document.querySelector("#video-gallery");
 const videoCount=document.querySelector("#video-count");
 if(!videoGallery)return;
 try{
  const response=await fetch("data/videos-manifest.json?v=1",{cache:"no-store"});
  if(!response.ok)throw new Error("video manifest unavailable");
  const manifest=await response.json();
  const videos=(manifest.files||[]).map(file=>({name:file.name,download_url:file.url}));
  videoGallery.replaceChildren();
  videoCount.textContent=videos.length+" VIDEOS";
  if(!videos.length){videoGallery.innerHTML='<p class="video-empty">Add MP4, MOV or WebM files to the videos folder in GitHub. They will appear here automatically.</p>';return;}
  videos.forEach((file,index)=>{
   const card=document.createElement("article");card.className="video-card";
   const serial=document.createElement("span");serial.className="media-serial";serial.textContent=(file.name.match(/^([0-9]{3}) /)||[])[1]||String(index+1).padStart(3,"0");
   const player=document.createElement("video");player.controls=true;player.playsInline=true;player.preload="metadata";const thumbnailName=file.name.replace(/^\d{3}\s+/, "").slice(0,file.name.replace(/^\d{3}\s+/, "").lastIndexOf("."));player.poster="https://raw.githubusercontent.com/"+OWNER+"/"+REPO+"/main/video-thumbnails/"+encodeURIComponent(thumbnailName)+".webp";player.src=file.download_url;player.setAttribute("aria-label",file.name);
   const title=document.createElement("p");title.className="video-title";title.textContent=file.name.slice(0,file.name.lastIndexOf("."));
   player.addEventListener("play",()=>videoGallery.querySelectorAll("video").forEach(other=>{if(other!==player)other.pause();}));
   card.append(serial,player);videoGallery.appendChild(card);
  });
 }catch(error){
  videoCount.textContent="CASA VIDEOS";
  videoGallery.innerHTML='<p class="video-empty">The videos folder is already set up. The gallery could not load it right now. Please refresh the page in a moment.</p>';
 }
}
loadVideos();


// Discreet, non-blocking visitor assistance prompt.
(function initHelpWidget(){
 const widget=document.querySelector("#help-widget");
 const teaser=document.querySelector("#help-teaser");
 const panel=document.querySelector("#help-panel");
 const close=document.querySelector("#help-close");
 const dismiss=document.querySelector("#help-dismiss");
 if(!widget||!teaser||!panel)return;
 let dismissed=false;
 window.setTimeout(()=>{if(!dismissed)widget.classList.add("help-visible");},3000);
 teaser.addEventListener("click",event=>{
  if(event.target===dismiss)return;
  const opening=panel.hidden;
  panel.hidden=!opening;
  teaser.setAttribute("aria-expanded",String(opening));
  widget.classList.toggle("help-open",opening);
 });
 close.addEventListener("click",()=>{
  panel.hidden=true;teaser.setAttribute("aria-expanded","false");widget.classList.remove("help-open");
 });
 dismiss.addEventListener("click",event=>{
  event.stopPropagation();widget.hidden=true;
  try{sessionStorage.setItem("casaHelpDismissed","1");}catch(e){}
 });
})();


// Quick navigation between the image and video collections.
(function initCollectionNavigation(){
 const floating=document.querySelector(".collection-float-nav");
 const targets=[...document.querySelectorAll("[data-collection-target]")];
 const collection=document.querySelector("#collection");
 const videos=document.querySelector("#videos");
 if(!floating||!collection||!videos)return;
 const updateCounts=()=>{
  const imageCount=String(allImages.length||((document.querySelector("#count")?.textContent.match(/^\s*(\d+)/)||[])[1]||"0"));
  const videoCount=(document.querySelector("#video-count")?.textContent.match(/^\s*(\d+)/)||[])[1]||"3";
  ["switch-image-count","float-image-count"].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=imageCount;});
  ["switch-video-count","float-video-count"].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=videoCount;});
 };
 const setActive=id=>targets.forEach(link=>link.classList.toggle("is-active",link.dataset.collectionTarget===id));
 targets.forEach(link=>link.addEventListener("click",event=>{
  const target=document.getElementById(link.dataset.collectionTarget);
  if(!target)return;
  event.preventDefault();
  target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  setActive(link.dataset.collectionTarget);
 }));
 const sectionObserver=new IntersectionObserver(entries=>{
  const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
  if(visible)setActive(visible.target.id);
 },{rootMargin:"-20% 0px -55% 0px",threshold:[0,.1,.25,.5]});
 sectionObserver.observe(collection);sectionObserver.observe(videos);
 const visibilityObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>floating.classList.toggle("is-hidden",!entry.isIntersecting));
 },{threshold:0});
 visibilityObserver.observe(collection);
 updateCounts();
 new MutationObserver(updateCounts).observe(document.querySelector("#count"),{childList:true,characterData:true,subtree:true});
 new MutationObserver(updateCounts).observe(document.querySelector("#video-count"),{childList:true,characterData:true,subtree:true});
})();
