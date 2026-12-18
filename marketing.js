"use strict";
const $=id=>document.getElementById(id);
const form=$("request"), preview=$("preview"), result=$("message"), store=$("store"), status=$("status");
const recipient="kamil87przybylski@gmail.com";
function normalize(input){
 const value=input.trim();if(!value)return "";
 if(/[\s\\]/.test(value))throw new Error();
 if(/^[a-z][a-z0-9+.-]*:\/\//i.test(value)&&!/^https?:\/\//i.test(value))throw new Error();
 const u=new URL(/^https?:\/\//i.test(value)?value:"https://"+value);
 if(!["https:","http:"].includes(u.protocol)||!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(u.hostname)||u.username||u.password)throw new Error();
 return u.href;
}
for(const button of document.querySelectorAll("[data-filter]"))button.addEventListener("click",()=>{
 const value=button.dataset.filter;let count=0;
 for(const control of document.querySelectorAll("[data-filter]"))control.setAttribute("aria-pressed",String(control===button));
 for(const row of document.querySelectorAll("[data-kind]")){row.hidden=value!=="all"&&row.dataset.kind!==value;if(!row.hidden)count++}
 $("count").textContent=count===1?"Wyświetlono 1 pozycję.":"Wyświetlono "+count+" pozycje.";
});
function clearPreview(){
 preview.hidden=true;result.value="";$("draft").removeAttribute("href");status.textContent="";
}
for(const link of document.querySelectorAll("[data-package]"))link.addEventListener("click",()=>{$("package").value=link.dataset.package;clearPreview()});
form.addEventListener("input",()=>{store.setCustomValidity("");clearPreview()});
form.addEventListener("change",clearPreview);
form.addEventListener("submit",event=>{
 event.preventDefault();clearPreview();
 if(!form.reportValidity()||!$("consent").checked)return;
 const company=$("company").value.trim();
 if(!company){status.textContent="Wpisz nazwę firmy."; $("company").focus();return}
 let url;
 try{url=normalize(store.value)}catch{store.setCustomValidity("Podaj poprawny adres sklepu lub zostaw pole puste.");store.reportValidity();store.focus();return}
 const chosen=$("package").value;
 const label=chosen==="Próbka bezpłatna"?"Próbka bezpłatna — do 10 SKU, 0 zł":chosen==="Porównanie CSV"?"Porównanie CSV — dwa pliki, cyklicznie od 350 zł netto/mies.":chosen;
 const subject="CatalogBoost AI: "+label+" — "+company;
 const body=["Zakres: "+label,"Firma: "+company,"E-mail: "+$("email").value.trim(),url?"Sklep: "+url:"",$("scope").value.trim()?"Opis: "+$("scope").value.trim():"","Zgoda na kontakt w sprawie tego zgłoszenia: tak."].filter(Boolean).join("\n");
 result.value="Odbiorca: "+recipient+"\nTemat: "+subject+"\n\n"+body;
 $("draft").href="mailto:"+recipient+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
 preview.hidden=false;result.focus();status.textContent="Podgląd gotowy. Wiadomość nie została wysłana.";
});
$("copy").addEventListener("click",async()=>{
 if(preview.hidden)return;
 try{await navigator.clipboard.writeText(result.value);status.textContent="Skopiowano zgłoszenie. Wiadomość nie została wysłana."}
 catch{result.focus();result.select();status.textContent="Użyj polecenia Kopiuj na zaznaczonej treści."}
});
