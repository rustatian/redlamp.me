/**
 * Inline bootstrap script injected into the SPA head with a per-request CSP nonce.
 * Sets data-theme, data-appearance, and data-holiday on <html> before first paint.
 */
export const INLINE_THEME_SCRIPT =
	"try{var d=document.documentElement.dataset,t='';try{t=localStorage.getItem('leetcode:appearance')}catch(e){}if(t!=='light'&&t!=='dark'){var p=typeof location!=='undefined'?location.pathname:'';t=p==='/leetcode'||p.indexOf('/leetcode/')===0?'dark':(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}d.theme=t;d.appearance=t;var h='';try{h=localStorage.getItem('redlamp:holiday')}catch(e){}if(h!=='on'&&h!=='off'){var n=new Date(),m=n.getMonth(),k=n.getDate();h=(m===11&&k>=15)||(m===0&&k<=15)?'on':'off'}d.holiday=h}catch(e){}";
