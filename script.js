const OWNER="varmoraj",REPO="Casa",FOLDER="media";
const gallery=document.querySelector("#gallery"),message=document.querySelector("#message"),count=document.querySelector("#count"),box=document.querySelector("#lightbox"),boxImg=box.querySelector("img");
let images=[],current=0;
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
 document.querySelector("#contact-address").textContent=details.address;
 const map=document.querySelector("#contact-map");map.href=details.map;
}
renderContact();
async function loadGallery(){
 try{
  const response=await fetch("https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+FOLDER,{headers:{Accept:"application/vnd.github+json"}});
  if(!response.ok)throw new Error("folder");
  const files=await response.json();
  images=files.filter(f=>f.type==="file"&&/\.(jpe?g|png|webp|gif|avif)$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));
  const heroFrame=document.querySelector("#hero-image-frame");
  if(images.length&&heroFrame){const heroImg=document.createElement("img");heroImg.src=images[0].download_url;heroImg.alt="CASA furniture showcase";heroImg.fetchPriority="high";heroFrame.appendChild(heroImg);}
  gallery.innerHTML="";
  count.textContent=images.length+" IMAGES IN THE COLLECTION";
  if(!images.length){gallery.innerHTML='<div class="loading">Your collection is ready for its first image.<br><br>Add any JPG, PNG, WEBP, GIF or AVIF files to the media folder in GitHub.</div>';return;}
  images.forEach((item,index)=>{
   const button=document.createElement("button");button.className="gallery-card";button.type="button";button.style.animationDelay=Math.min(index*55,550)+"ms";
   const img=document.createElement("img");img.src=item.download_url;img.alt=item.name.replace(/[-_]/g," ").replace(/\.[^.]+$/,"");img.loading="lazy";img.decoding="async";
   button.appendChild(img);button.addEventListener("click",()=>openImage(index));gallery.appendChild(button);
  });
  const revealObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");revealObserver.unobserve(entry.target);}})},{threshold:.08,rootMargin:"0px 0px 70px 0px"});
  gallery.querySelectorAll(".gallery-card").forEach((card,index)=>{card.style.transitionDelay=(index%6)*65+"ms";revealObserver.observe(card);});
  message.textContent="New images added to the GitHub media folder appear here automatically.";
 }catch(e){gallery.innerHTML='<div class="loading">Create a folder named media in this repository and add your images.<br><br>No special filenames are needed.</div>';count.textContent="YOUR COLLECTION";}
}
function openImage(i){current=i;boxImg.src=images[i].download_url;boxImg.alt=images[i].name;box.querySelector("small").textContent=(i+1)+" / "+images.length;box.classList.add("open");document.body.style.overflow="hidden";}
function closeImage(){box.classList.remove("open");document.body.style.overflow="";}
function moveImage(d){openImage((current+d+images.length)%images.length);}
box.querySelector(".close").addEventListener("click",closeImage);box.querySelector(".prev").addEventListener("click",()=>moveImage(-1));box.querySelector(".next").addEventListener("click",()=>moveImage(1));box.addEventListener("click",e=>{if(e.target===box)closeImage();});
document.addEventListener("keydown",e=>{if(!box.classList.contains("open"))return;if(e.key==="Escape")closeImage();if(e.key==="ArrowLeft")moveImage(-1);if(e.key==="ArrowRight")moveImage(1);});
const menu=document.querySelector(".menu"),nav=document.querySelector("nav");menu.addEventListener("click",()=>nav.classList.toggle("open"));nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
loadGallery();
// Subtle scroll progress accent
let progressTick=false;window.addEventListener("scroll",()=>{if(progressTick)return;progressTick=true;requestAnimationFrame(()=>{const max=document.documentElement.scrollHeight-window.innerHeight;document.documentElement.style.setProperty("--page-progress",max>0?String(window.scrollY/max):"0");progressTick=false;});},{passive:true});
