import {DishariError} from './http.js';

export const tags={bn:'bn-BD',en:'en',hi:'hi-Deva',ccp:'ccp-Cakm-BD',mhq:'rmz-Mymr-BD',trp:'trp-Beng-BD',sat:'sat-Olck',grt:'grt-Latn'};
const cache=new Map();
let locale=document.documentElement.dataset.ui||'bn';
export function getLocale(){return locale}
export async function loadLocale(code){
  if(!Object.hasOwn(tags,code))throw new DishariError('validation','error.locale');
  if(!cache.has(code)){
    const request=fetch(new URL('../locales/'+code+'.json',import.meta.url),{mode:'same-origin'})
      .then(res=>{if(!res.ok)throw new DishariError('transport','error.http',{status:res.status});return res.json()})
      .catch(cause=>{cache.delete(code);throw new DishariError('transport','error.parse',{cause})});
    cache.set(code,request);
    const dict=await request;
    cache.set(code,dict);
  }
  return cache.get(code);
}
export function t(key,params={}){
  for(const id of [locale,'bn','en']){
    const msg=cache.get(id)?.[key];
    if(typeof msg==='string'&&msg.trim())return msg.replace(/\{(\w+)\}/g,(_,n)=>String(params[n]??''));
  }
  return 'Text unavailable';
}
export async function setLocale(code){
  await Promise.all([loadLocale('bn'),loadLocale('en'),loadLocale(code)]);
  locale=code;
  const html=document.documentElement;
  html.dataset.ui=code;
  html.lang=tags[code];
  html.dir='ltr';
  document.dispatchEvent(new CustomEvent('i18n:change',{detail:{locale:code}}));
}
