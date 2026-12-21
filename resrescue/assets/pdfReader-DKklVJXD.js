import{c as e}from"./index-BWVOhaho.js";var t=new URL(`pdf.worker.min-CIqJB0yW.mjs`,import.meta.url).href;function n(e){let t=``,n=null;for(let r of e){if(typeof r.str!=`string`)continue;let e=r.transform[4],i=r.transform[5],a=Math.max(Math.abs(r.transform[3])||0,r.height||0,1);n&&(Math.abs(i-n.y)>a*.4?t.endsWith(`
`)||(t+=`
`):e-(n.x+n.width)>a*.15&&!/\s$/.test(t)&&!/^\s/.test(r.str)&&(t+=` `)),t+=r.str,r.hasEOL&&!t.endsWith(`
`)&&(t+=`
`),r.str!==``&&(n={x:e,y:i,width:r.width||0})}return t}async function r(e,t){let r=e.getDocument({data:t,disableFontFace:!0,useSystemFonts:!1,verbosity:0});try{let e=await r.promise,t=[];for(let r=1;r<=e.numPages;r++){let i=await e.getPage(r),a=await i.getTextContent();t.push(n(a.items)),i.cleanup()}return t.join(`

`).trim()}finally{await r.destroy()}}var i=null,a=()=>i??=e(()=>import(`./pdf-C29Kh7HW.js`).then(e=>(e.GlobalWorkerOptions.workerSrc=t,e)),[],import.meta.url);async function o(e){return await r(await a(),new Uint8Array(e.slice(0)))}export{o as readPdfInBrowser};