function Oe(n){if(n===void 0)throw ReferenceError("this hasn't been initialised - super() hasn't been called");return n}function Ws(n,e){n.prototype=Object.create(e.prototype),n.prototype.constructor=n,n.__proto__=e}/*!
 * GSAP 3.15.0
 * https://gsap.com
 *
 * @license Copyright 2008-2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license
 * @author: Jack Doyle, jack@greensock.com
*/var me={autoSleep:120,force3D:"auto",nullTargetWarn:1,units:{lineHeight:""}},Dt={duration:0.5,overwrite:!1,delay:0},Nn,ie,H,Se=1e8,z=1/Se,Rn=Math.PI*2,Ma=Rn/4,Oa=0,{sqrt:Gs,cos:Da,sin:La}=Math,ne=function(e){return typeof e==="string"},K=function(e){return typeof e==="function"},Le=function(e){return typeof e==="number"},an=function(e){return typeof e>"u"},Ee=function(e){return typeof e==="object"},fe=function(e){return e!==!1},Fn=function(){return typeof window<"u"},Yt=function(e){return K(e)||ne(e)},Ks=typeof ArrayBuffer==="function"&&ArrayBuffer.isView||function(){},oe=Array.isArray,Ia=/random\([^)]+\)/g,Na=/,\s*/g,Fs=/(?:-?\.?\d|\.)+/gi,zn=/[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g,tt=/[-+=.]*\d+[.e-]*\d*[a-z%]*/g,yn=/[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi,Bn=/[+-]=-?[.\d]+/,Fa=/[^,'"\[\]\s]+/gi,za=/^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i,j,Re,An,qn,ye={},Zt={},Ys,Xs=function(e){return(Zt=pt(e,ye))&&le},rn=function(e,t){return console.warn("Invalid property",e,"set to",t,"Missing plugin? gsap.registerPlugin()")},Lt=function(e,t){return!t&&console.warn(e)},Qs=function(e,t){return e&&(ye[e]=t)&&Zt&&(Zt[e]=t)||ye},It=function(){return 0},Ba={suppressEvents:!0,isStart:!0,kill:!1},Xt={suppressEvents:!0,kill:!1},qa={suppressEvents:!0},Hn={},ze=[],En={},Js,pe={},wn={},zs=30,Qt=[],Un="",jn=function(e){var t=e[0],s,i;if(Ee(t)||K(t)||(e=[e]),!(s=(t._gsap||{}).harness)){i=Qt.length;while(i--&&!Qt[i].targetTest(t));s=Qt[i]}i=e.length;while(i--)e[i]&&(e[i]._gsap||(e[i]._gsap=new Kn(e[i],s)))||e.splice(i,1);return e},Be=function(e){return e._gsap||jn(xe(e))[0]._gsap},Vn=function(e,t,s){return(s=e[t])&&K(s)?e[t]():an(s)&&e.getAttribute&&e.getAttribute(t)||s},de=function(e,t){return(e=e.split(",")).forEach(t)||e},Y=function(e){return Math.round(e*1e5)/1e5||0},U=function(e){return Math.round(e*1e7)/1e7||0},nt=function(e,t){var s=t.charAt(0),i=parseFloat(t.substr(2));return e=parseFloat(e),s==="+"?e+i:s==="-"?e-i:s==="*"?e*i:e/i},Ha=function(e,t){var s=t.length,i=0;for(;e.indexOf(t[i])<0&&++i<s;);return i<s},en=function(){var e=ze.length,t=ze.slice(0),s,i;En={},ze.length=0;for(s=0;s<e;s++)i=t[s],i&&i._lazy&&(i.render(i._lazy[0],i._lazy[1],!0)._lazy=0)},Wn=function(e){return!!(e._initted||e._startAt||e.add)},Zs=function(e,t,s,i){ze.length&&!ie&&en(),e.render(t,s,i||!!(ie&&t<0&&Wn(e))),ze.length&&!ie&&en()},ei=function(e){var t=parseFloat(e);return(t||t===0)&&(e+"").match(Fa).length<2?t:ne(e)?e.trim():e},ti=function(e){return e},ge=function(e,t){for(var s in t)s in e||(e[s]=t[s]);return e},Ua=function(e){return function(t,s){for(var i in s)i in t||i==="duration"&&e||i==="ease"||(t[i]=s[i])}},pt=function(e,t){for(var s in t)e[s]=t[s];return e},Bs=function n(e,t){for(var s in t)s!=="__proto__"&&s!=="constructor"&&s!=="prototype"&&(e[s]=Ee(t[s])?n(e[s]||(e[s]={}),t[s]):t[s]);return e},tn=function(e,t){var s={},i;for(i in e)i in t||(s[i]=e[i]);return s},Ct=function(e){var t=e.parent||j,s=e.keyframes?Ua(oe(e.keyframes)):ge;if(fe(e.inherit))while(t)s(e,t.vars.defaults),t=t.parent||t._dp;return e},ja=function(e,t){var s=e.length,i=s===t.length;while(i&&s--&&e[s]===t[s]);return s<0},ni=function(e,t,s,i,a){if(s===void 0)s="_first";if(i===void 0)i="_last";var r=e[i],o;if(a){o=t[a];while(r&&r[a]>o)r=r._prev}if(r)t._next=r._next,r._next=t;else t._next=e[s],e[s]=t;if(t._next)t._next._prev=t;else e[i]=t;return t._prev=r,t.parent=t._dp=e,t},zt=function(e,t,s,i){if(s===void 0)s="_first";if(i===void 0)i="_last";var{_prev:a,_next:r}=t;if(a)a._next=r;else if(e[s]===t)e[s]=r;if(r)r._prev=a;else if(e[i]===t)e[i]=a;t._next=t._prev=t.parent=null},qe=function(e,t){e.parent&&(!t||e.parent.autoRemoveChildren)&&e.parent.remove&&e.parent.remove(e),e._act=0},Je=function(e,t){if(e&&(!t||t._end>e._dur||t._start<0)){var s=e;while(s)s._dirty=1,s=s.parent}return e},Va=function(e){var t=e.parent;while(t&&t.parent)t._dirty=1,t.totalDuration(),t=t.parent;return e},Pn=function(e,t,s,i){return e._startAt&&(ie?e._startAt.revert(Xt):e.vars.immediateRender&&!e.vars.autoRevert||e._startAt.render(t,!0,i))},Wa=function n(e){return!e||e._ts&&n(e.parent)},qs=function(e){return e._repeat?ht(e._tTime,e=e.duration()+e._rDelay)*e:0},ht=function(e,t){var s=Math.floor(e=U(e/t));return e&&s===e?s-1:s},nn=function(e,t){return(e-t._start)*t._ts+(t._ts>=0?0:t._dirty?t.totalDuration():t._tDur)},on=function(e){return e._end=U(e._start+(e._tDur/Math.abs(e._ts||e._rts||z)||0))},ln=function(e,t){var s=e._dp;if(s&&s.smoothChildTiming&&e._ts)e._start=U(s._time-(e._ts>0?t/e._ts:((e._dirty?e.totalDuration():e._tDur)-t)/-e._ts)),on(e),s._dirty||Je(s,e);return e},si=function(e,t){var s;if(t._time||!t._dur&&t._initted||t._start<e._time&&(t._dur||!t.add)){if(s=nn(e.rawTime(),t),!t._dur||Bt(0,t.totalDuration(),s)-t._tTime>z)t.render(s,!0)}if(Je(e,t)._dp&&e._initted&&e._time>=e._dur&&e._ts){if(e._dur<e.duration()){s=e;while(s._dp)s.rawTime()>=0&&s.totalTime(s._tTime),s=s._dp}e._zTime=-z}},Ae=function(e,t,s,i){return t.parent&&qe(t),t._start=U((Le(s)?s:s||e!==j?ke(e,s,t):e._time)+t._delay),t._end=U(t._start+(t.totalDuration()/Math.abs(t.timeScale())||0)),ni(e,t,"_first","_last",e._sort?"_start":0),Cn(t)||(e._recent=t),i||si(e,t),e._ts<0&&ln(e,e._tTime),e},ii=function(e,t){return(ye.ScrollTrigger||rn("scrollTrigger",t))&&ye.ScrollTrigger.create(t,e)},ai=function(e,t,s,i,a){if(Qn(e,t,a),!e._initted)return 1;if(!s&&e._pt&&!ie&&(e._dur&&e.vars.lazy!==!1||!e._dur&&e.vars.lazy)&&Js!==he.frame)return ze.push(e),e._lazy=[a,i],1},Ga=function n(e){var t=e.parent;return t&&t._ts&&t._initted&&!t._lock&&(t.rawTime()<0||n(t))},Cn=function(e){var t=e.data;return t==="isFromStart"||t==="isStart"},Ka=function(e,t,s,i){var a=e.ratio,r=t<0||!t&&(!e._start&&Ga(e)&&!(!e._initted&&Cn(e))||(e._ts<0||e._dp._ts<0)&&!Cn(e))?0:1,o=e._rDelay,c=0,u,p,f;if(o&&e._repeat){if(c=Bt(0,e._tDur,t),p=ht(c,o),e._yoyo&&p&1&&(r=1-r),p!==ht(e._tTime,o))a=1-r,e.vars.repeatRefresh&&e._initted&&e.invalidate()}if(r!==a||ie||i||e._zTime===z||!t&&e._zTime){if(!e._initted&&ai(e,t,i,s,c))return;f=e._zTime,e._zTime=t||(s?z:0),s||(s=t&&!f),e.ratio=r,e._from&&(r=1-r),e._time=0,e._tTime=c,u=e._pt;while(u)u.r(r,u.d),u=u._next;if(t<0&&Pn(e,t,s,!0),e._onUpdate&&!s&&be(e,"onUpdate"),c&&e._repeat&&!s&&e.parent&&be(e,"onRepeat"),(t>=e._tDur||t<0)&&e.ratio===r){if(r&&qe(e,1),!s&&!ie)be(e,r?"onComplete":"onReverseComplete",!0),e._prom&&e._prom()}}else if(!e._zTime)e._zTime=t},Ya=function(e,t,s){var i;if(s>t){i=e._first;while(i&&i._start<=s){if(i.data==="isPause"&&i._start>t)return i;i=i._next}}else{i=e._last;while(i&&i._start>=s){if(i.data==="isPause"&&i._start<t)return i;i=i._prev}}},ft=function(e,t,s,i){var a=e._repeat,r=U(t)||0,o=e._tTime/e._tDur;return o&&!i&&(e._time*=r/e._dur),e._dur=r,e._tDur=!a?r:a<0?10000000000:U(r*(a+1)+e._rDelay*a),o>0&&!i&&ln(e,e._tTime=e._tDur*o),e.parent&&on(e),s||Je(e.parent,e),e},Hs=function(e){return e instanceof re?Je(e):ft(e,e._dur)},Xa={_start:0,endTime:It,totalDuration:It},ke=function n(e,t,s){var i=e.labels,a=e._recent||Xa,r=e.duration()>=Se?a.endTime(!1):e._dur,o,c,u;if(ne(t)&&(isNaN(t)||(t in i))){if(c=t.charAt(0),u=t.substr(-1)==="%",o=t.indexOf("="),c==="<"||c===">")return o>=0&&(t=t.replace(/=/,"")),(c==="<"?a._start:a.endTime(a._repeat>=0))+(parseFloat(t.substr(1))||0)*(u?(o<0?a:s).totalDuration()/100:1);if(o<0)return t in i||(i[t]=r),i[t];if(c=parseFloat(t.charAt(o-1)+t.substr(o+1)),u&&s)c=c/100*(oe(s)?s[0]:s).totalDuration();return o>1?n(e,t.substr(0,o-1),s)+c:r+c}return t==null?r:+t},Mt=function(e,t,s){var i=Le(t[1]),a=(i?2:1)+(e<2?0:1),r=t[a],o,c;if(i&&(r.duration=t[1]),r.parent=s,e){o=r,c=s;while(c&&!("immediateRender"in o))o=c.vars.defaults||{},c=fe(c.vars.inherit)&&c.parent;r.immediateRender=fe(o.immediateRender),e<2?r.runBackwards=1:r.startAt=t[a-1]}return new J(t[0],r,t[a+1])},He=function(e,t){return e||e===0?t(e):t},Bt=function(e,t,s){return s<e?e:s>t?t:s},ae=function(e,t){return!ne(e)||!(t=za.exec(e))?"":t[1]},Qa=function(e,t,s){return He(s,function(i){return Bt(e,t,i)})},Mn=[].slice,ri=function(e,t){return e&&Ee(e)&&"length"in e&&(!t&&!e.length||(e.length-1 in e)&&Ee(e[0]))&&!e.nodeType&&e!==Re},Ja=function(e,t,s){if(s===void 0)s=[];return e.forEach(function(i){var a;return ne(i)&&!t||ri(i,1)?(a=s).push.apply(a,xe(i)):s.push(i)})||s},xe=function(e,t,s){return H&&!t&&H.selector?H.selector(e):ne(e)&&!s&&(An||!mt())?Mn.call((t||qn).querySelectorAll(e),0):oe(e)?Ja(e,s):ri(e)?Mn.call(e,0):e?[e]:[]},On=function(e){return e=xe(e)[0]||Lt("Invalid scope")||{},function(t){var s=e.current||e.nativeElement||e;return xe(t,s.querySelectorAll?s:s===e?Lt("Invalid scope")||qn.createElement("div"):e)}},oi=function(e){return e.sort(function(){return 0.5-Math.random()})},li=function(e){if(K(e))return e;var t=Ee(e)?e:{each:e},s=Ze(t.ease),i=t.from||0,a=parseFloat(t.base)||0,r={},o=i>0&&i<1,c=isNaN(i)||o,u=t.axis,p=i,f=i;if(ne(i))p=f={center:0.5,edges:0.5,end:1}[i]||0;else if(!o&&c)p=i[0],f=i[1];return function(m,g,_){var h=(_||t).length,v=r[h],w,y,k,S,b,P,x,R,T;if(!v){if(T=t.grid==="auto"?0:(t.grid||[1,Se])[1],!T){x=-Se;while(x<(x=_[T++].getBoundingClientRect().left)&&T<h);T<h&&T--}v=r[h]=[],w=c?Math.min(T,h)*p-0.5:i%T,y=T===Se?0:c?h*f/T-0.5:i/T|0,x=0,R=Se;for(P=0;P<h;P++)k=P%T-w,S=y-(P/T|0),v[P]=b=!u?Gs(k*k+S*S):Math.abs(u==="y"?S:k),b>x&&(x=b),b<R&&(R=b);i==="random"&&oi(v),v.max=x-R,v.min=R,v.v=h=(parseFloat(t.amount)||parseFloat(t.each)*(T>h?h-1:!u?Math.max(T,h/T):u==="y"?h/T:T)||0)*(i==="edges"?-1:1),v.b=h<0?a-h:a,v.u=ae(t.amount||t.each)||0,s=s&&h<0?ur(s):s}return h=(v[m]-v.min)/v.max||0,U(v.b+(s?s(h):h)*v.v)+v.u}},Dn=function(e){var t=Math.pow(10,((e+"").split(".")[1]||"").length);return function(s){var i=U(Math.round(parseFloat(s)/e)*e*t);return(i-i%1)/t+(Le(s)?0:ae(s))}},di=function(e,t){var s=oe(e),i,a;if(!s&&Ee(e))if(i=s=e.radius||Se,e.values){if(e=xe(e.values),a=!Le(e[0]))i*=i}else e=Dn(e.increment);return He(t,!s?Dn(e):K(e)?function(r){return a=e(r),Math.abs(a-r)<=i?a:r}:function(r){var o=parseFloat(a?r.x:r),c=parseFloat(a?r.y:0),u=Se,p=0,f=e.length,m,g;while(f--){if(a)m=e[f].x-o,g=e[f].y-c,m=m*m+g*g;else m=Math.abs(e[f]-o);if(m<u)u=m,p=f}return p=!i||u<=i?e[p]:r,a||p===r||Le(r)?p:p+ae(r)})},ci=function(e,t,s,i){return He(oe(e)?!t:s===!0?!!(s=0):!i,function(){return oe(e)?e[~~(Math.random()*e.length)]:(s=s||0.00001)&&(i=s<1?Math.pow(10,(s+"").length-2):1)&&Math.floor(Math.round((e-s/2+Math.random()*(t-e+s*0.99))/s)*s*i)/i})},Za=function(){for(var e=arguments.length,t=Array(e),s=0;s<e;s++)t[s]=arguments[s];return function(i){return t.reduce(function(a,r){return r(a)},i)}},er=function(e,t){return function(s){return e(parseFloat(s))+(t||ae(s))}},tr=function(e,t,s){return pi(e,t,0,1,s)},ui=function(e,t,s){return He(s,function(i){return e[~~t(i)]})},nr=function n(e,t,s){var i=t-e;return oe(e)?ui(e,n(0,e.length),t):He(s,function(a){return(i+(a-e)%i)%i+e})},sr=function n(e,t,s){var i=t-e,a=i*2;return oe(e)?ui(e,n(0,e.length-1),t):He(s,function(r){return r=(a+(r-e)%a)%a||0,e+(r>i?a-r:r)})},gt=function(e){return e.replace(Ia,function(t){var s=t.indexOf("[")+1,i=t.substring(s||7,s?t.indexOf("]"):t.length-1).split(Na);return ci(s?i:+i[0],s?0:+i[1],+i[2]||0.00001)})},pi=function(e,t,s,i,a){var r=t-e,o=i-s;return He(a,function(c){return s+((c-e)/r*o||0)})},ir=function n(e,t,s,i){var a=isNaN(e+t)?0:function(g){return(1-g)*e+g*t};if(!a){var r=ne(e),o={},c,u,p,f,m;if(s===!0&&(i=1)&&(s=null),r)e={p:e},t={p:t};else if(oe(e)&&!oe(t)){p=[],f=e.length,m=f-2;for(u=1;u<f;u++)p.push(n(e[u-1],e[u]));f--,a=function(_){_*=f;var h=Math.min(m,~~_);return p[h](_-h)},s=t}else if(!i)e=pt(oe(e)?[]:{},e);if(!p){for(c in t)Yn.call(o,e,c,"get",t[c]);a=function(_){return es(_,o)||(r?e.p:e)}}}return He(s,a)},Us=function(e,t,s){var i=e.labels,a=Se,r,o,c;for(r in i)if(o=i[r]-t,o<0===!!s&&o&&a>(o=Math.abs(o)))c=r,a=o;return c},be=function(e,t,s){var i=e.vars,a=i[t],r=H,o=e._ctx,c,u,p;if(!a)return;return c=i[t+"Params"],u=i.callbackScope||e,s&&ze.length&&en(),o&&(H=o),p=c?a.apply(u,c):a.call(u),H=r,p},Et=function(e){return qe(e),e.scrollTrigger&&e.scrollTrigger.kill(!!ie),e.progress()<1&&be(e,"onInterrupt"),e},ut,hi=[],fi=function(e){if(!e)return;if(e=!e.name&&e.default||e,Fn()||e.headless){var t=e.name,s=K(e),i=t&&!s&&e.init?function(){this._props=[]}:e,a={init:It,render:es,add:Yn,kill:wr,modifier:yr,rawVars:0},r={targetTest:0,get:0,getSetter:dn,aliases:{},register:0};if(mt(),e!==i){if(pe[t])return;if(ge(i,ge(tn(e,a),r)),pt(i.prototype,pt(a,tn(e,r))),pe[i.prop=t]=i,e.targetTest)Qt.push(i),Hn[t]=1;t=(t==="css"?"CSS":t.charAt(0).toUpperCase()+t.substr(1))+"Plugin"}Qs(t,i),e.register&&e.register(le,i,ce)}else hi.push(e)},F=255,Pt={aqua:[0,F,F],lime:[0,F,0],silver:[192,192,192],black:[0,0,0],maroon:[128,0,0],teal:[0,128,128],blue:[0,0,F],navy:[0,0,128],white:[F,F,F],olive:[128,128,0],yellow:[F,F,0],orange:[F,165,0],gray:[128,128,128],purple:[128,0,128],green:[0,128,0],red:[F,0,0],pink:[F,192,203],cyan:[0,F,F],transparent:[F,F,F,0]},$n=function(e,t,s){return e+=e<0?1:e>1?-1:0,(e*6<1?t+(s-t)*e*6:e<0.5?s:e*3<2?t+(s-t)*(0.6666666666666666-e)*6:t)*F+0.5|0},mi=function(e,t,s){var i=!e?Pt.black:Le(e)?[e>>16,e>>8&F,e&F]:0,a,r,o,c,u,p,f,m,g,_;if(!i){if(e.substr(-1)===",")e=e.substr(0,e.length-1);if(Pt[e])i=Pt[e];else if(e.charAt(0)==="#"){if(e.length<6)a=e.charAt(1),r=e.charAt(2),o=e.charAt(3),e="#"+a+a+r+r+o+o+(e.length===5?e.charAt(4)+e.charAt(4):"");if(e.length===9)return i=parseInt(e.substr(1,6),16),[i>>16,i>>8&F,i&F,parseInt(e.substr(7),16)/255];e=parseInt(e.substr(1),16),i=[e>>16,e>>8&F,e&F]}else if(e.substr(0,3)==="hsl"){if(i=_=e.match(Fs),!t)c=+i[0]%360/360,u=+i[1]/100,p=+i[2]/100,r=p<=0.5?p*(u+1):p+u-p*u,a=p*2-r,i.length>3&&(i[3]*=1),i[0]=$n(c+0.3333333333333333,a,r),i[1]=$n(c,a,r),i[2]=$n(c-0.3333333333333333,a,r);else if(~e.indexOf("="))return i=e.match(zn),s&&i.length<4&&(i[3]=1),i}else i=e.match(Fs)||Pt.transparent;i=i.map(Number)}if(t&&!_){if(a=i[0]/F,r=i[1]/F,o=i[2]/F,f=Math.max(a,r,o),m=Math.min(a,r,o),p=(f+m)/2,f===m)c=u=0;else g=f-m,u=p>0.5?g/(2-f-m):g/(f+m),c=f===a?(r-o)/g+(r<o?6:0):f===r?(o-a)/g+2:(a-r)/g+4,c*=60;i[0]=~~(c+0.5),i[1]=~~(u*100+0.5),i[2]=~~(p*100+0.5)}return s&&i.length<4&&(i[3]=1),i},gi=function(e){var t=[],s=[],i=-1;return e.split(De).forEach(function(a){var r=a.match(tt)||[];t.push.apply(t,r),s.push(i+=r.length+1)}),t.c=s,t},js=function(e,t,s){var i="",a=(e+i).match(De),r=t?"hsla(":"rgba(",o=0,c,u,p,f;if(!a)return e;if(a=a.map(function(m){return(m=mi(m,t,1))&&r+(t?m[0]+","+m[1]+"%,"+m[2]+"%,"+m[3]:m.join(","))+")"}),s){if(p=gi(e),c=s.c,c.join(i)!==p.c.join(i)){u=e.replace(De,"1").split(tt),f=u.length-1;for(;o<f;o++)i+=u[o]+(~c.indexOf(o)?a.shift()||r+"0,0,0,0)":(p.length?p:a.length?a:s).shift())}}if(!u){u=e.split(De),f=u.length-1;for(;o<f;o++)i+=u[o]+a[o]}return i+u[f]},De=function(){var n="(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b",e;for(e in Pt)n+="|"+e+"\\b";return new RegExp(n+")","gi")}(),ar=/hsl[a]?\(/,Gn=function(e){var t=e.join(" "),s;if(De.lastIndex=0,De.test(t))return s=ar.test(t),e[1]=js(e[1],s),e[0]=js(e[0],s,gi(e[1])),!0},Nt,he=function(){var n=Date.now,e=500,t=33,s=n(),i=s,a=4.166666666666667,r=a,o=[],c,u,p,f,m,g,_=function h(v){var w=n()-i,y=v===!0,k,S,b,P;if((w>e||w<0)&&(s+=w-t),i+=w,b=i-s,k=b-r,k>0||y)P=++f.frame,m=b-f.time*1000,f.time=b=b/1000,r+=k+(k>=a?4:a-k),S=1;if(y||(c=u(h)),S)for(g=0;g<o.length;g++)o[g](b,m,P,v)};return f={time:0,frame:0,tick:function(){_(!0)},deltaRatio:function(v){return m/(1000/(v||60))},wake:function(){if(Ys){if(!An&&Fn())Re=An=window,qn=Re.document||{},ye.gsap=le,(Re.gsapVersions||(Re.gsapVersions=[])).push(le.version),Xs(Zt||Re.GreenSockGlobals||!Re.gsap&&Re||{}),hi.forEach(fi);p=typeof requestAnimationFrame<"u"&&requestAnimationFrame,c&&f.sleep(),u=p||function(v){return setTimeout(v,r-f.time*1000+1|0)},Nt=1,_(2)}},sleep:function(){(p?cancelAnimationFrame:clearTimeout)(c),Nt=0,u=It},lagSmoothing:function(v,w){e=v||1/0,t=Math.min(w||33,e)},fps:function(v){a=1000/(v||240),r=f.time*1000+a},add:function(v,w,y){var k=w?function(S,b,P,x){v(S,b,P,x),f.remove(k)}:v;return f.remove(v),o[y?"unshift":"push"](k),mt(),k},remove:function(v,w){~(w=o.indexOf(v))&&o.splice(w,1)&&g>=w&&g--},_listeners:o},f}(),mt=function(){return!Nt&&he.wake()},L={},rr=/^[\d.\-M][\d.\-,\s]/,or=/["']/g,lr=function(e){var t={},s=e.substr(1,e.length-3).split(":"),i=s[0],a=1,r=s.length,o,c,u;for(;a<r;a++)c=s[a],o=a!==r-1?c.lastIndexOf(","):c.length,u=c.substr(0,o),t[i]=isNaN(u)?u.replace(or,"").trim():+u,i=c.substr(o+1).trim();return t},dr=function(e){var t=e.indexOf("(")+1,s=e.indexOf(")"),i=e.indexOf("(",t);return e.substring(t,~i&&i<s?e.indexOf(")",s+1):s)},cr=function(e){var t=(e+"").split("("),s=L[t[0]];return s&&t.length>1&&s.config?s.config.apply(null,~e.indexOf("{")?[lr(t[1])]:dr(e).split(",").map(ei)):L._CE&&rr.test(e)?L._CE("",e):s},ur=function(e){return function(t){return 1-e(1-t)}},Ze=function(e,t){return!e?t:(K(e)?e:L[e]||cr(e))||t},st=function(e,t,s,i){if(s===void 0)s=function(c){return 1-t(1-c)};if(i===void 0)i=function(c){return c<0.5?t(c*2)/2:1-t((1-c)*2)/2};var a={easeIn:t,easeOut:s,easeInOut:i},r;return de(e,function(o){L[o]=ye[o]=a,L[r=o.toLowerCase()]=s;for(var c in a)L[r+(c==="easeIn"?".in":c==="easeOut"?".out":".inOut")]=L[o+"."+c]=a[c]}),a},_i=function(e){return function(t){return t<0.5?(1-e(1-t*2))/2:0.5+e((t-0.5)*2)/2}},kn=function n(e,t,s){var i=t>=1?t:1,a=(s||(e?0.3:0.45))/(t<1?t:1),r=a/Rn*(Math.asin(1/i)||0),o=function(p){return p===1?1:i*Math.pow(2,-10*p)*La((p-r)*a)+1},c=e==="out"?o:e==="in"?function(u){return 1-o(1-u)}:_i(o);return a=Rn/a,c.config=function(u,p){return n(e,u,p)},c},Sn=function n(e,t){if(t===void 0)t=1.70158;var s=function(r){return r?--r*r*((t+1)*r+t)+1:0},i=e==="out"?s:e==="in"?function(a){return 1-s(1-a)}:_i(s);return i.config=function(a){return n(e,a)},i};de("Linear,Quad,Cubic,Quart,Quint,Strong",function(n,e){var t=e<5?e+1:e;st(n+",Power"+(t-1),e?function(s){return Math.pow(s,t)}:function(s){return s},function(s){return 1-Math.pow(1-s,t)},function(s){return s<0.5?Math.pow(s*2,t)/2:1-Math.pow((1-s)*2,t)/2})});L.Linear.easeNone=L.none=L.Linear.easeIn;st("Elastic",kn("in"),kn("out"),kn());(function(n,e){var t=1/e,s=2*t,i=2.5*t,a=function(o){return o<t?n*o*o:o<s?n*Math.pow(o-1.5/e,2)+0.75:o<i?n*(o-=2.25/e)*o+0.9375:n*Math.pow(o-2.625/e,2)+0.984375};st("Bounce",function(r){return 1-a(1-r)},a)})(7.5625,2.75);st("Expo",function(n){return Math.pow(2,10*(n-1))*n+n*n*n*n*n*n*(1-n)});st("Circ",function(n){return-(Gs(1-n*n)-1)});st("Sine",function(n){return n===1?1:-Da(n*Ma)+1});st("Back",Sn("in"),Sn("out"),Sn());L.SteppedEase=L.steps=ye.SteppedEase={config:function(e,t){if(e===void 0)e=1;var s=1/e,i=e+(t?0:1),a=t?1:0,r=1-z;return function(o){return((i*Bt(0,r,o)|0)+a)*s}}};Dt.ease=L["quad.out"];de("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt",function(n){return Un+=n+","+n+"Params,"});var Kn=function(e,t){this.id=Oa++,e._gsap=this,this.target=e,this.harness=t,this.get=t?t.get:Vn,this.set=t?t.getSetter:dn},Ft=function(){function n(t){if(this.vars=t,this._delay=+t.delay||0,this._repeat=t.repeat===1/0?-2:t.repeat||0)this._rDelay=t.repeatDelay||0,this._yoyo=!!t.yoyo||!!t.yoyoEase;if(this._ts=1,ft(this,+t.duration,1,1),this.data=t.data,H)this._ctx=H,H.data.push(this);Nt||he.wake()}var e=n.prototype;return e.delay=function(s){if(s||s===0)return this.parent&&this.parent.smoothChildTiming&&this.startTime(this._start+s-this._delay),this._delay=s,this;return this._delay},e.duration=function(s){return arguments.length?this.totalDuration(this._repeat>0?s+(s+this._rDelay)*this._repeat:s):this.totalDuration()&&this._dur},e.totalDuration=function(s){if(!arguments.length)return this._tDur;return this._dirty=0,ft(this,this._repeat<0?s:(s-this._repeat*this._rDelay)/(this._repeat+1))},e.totalTime=function(s,i){if(mt(),!arguments.length)return this._tTime;var a=this._dp;if(a&&a.smoothChildTiming&&this._ts){ln(this,s),!a._dp||a.parent||si(a,this);while(a&&a.parent){if(a.parent._time!==a._start+(a._ts>=0?a._tTime/a._ts:(a.totalDuration()-a._tTime)/-a._ts))a.totalTime(a._tTime,!0);a=a.parent}if(!this.parent&&this._dp.autoRemoveChildren&&(this._ts>0&&s<this._tDur||this._ts<0&&s>0||!this._tDur&&!s))Ae(this._dp,this,this._start-this._delay)}if(this._tTime!==s||!this._dur&&!i||this._initted&&Math.abs(this._zTime)===z||!this._initted&&this._dur&&s||!s&&!this._initted&&(this.add||this._ptLookup))this._ts||(this._pTime=s),Zs(this,s,i);return this},e.time=function(s,i){return arguments.length?this.totalTime(Math.min(this.totalDuration(),s+qs(this))%(this._dur+this._rDelay)||(s?this._dur:0),i):this._time},e.totalProgress=function(s,i){return arguments.length?this.totalTime(this.totalDuration()*s,i):this.totalDuration()?Math.min(1,this._tTime/this._tDur):this.rawTime()>=0&&this._initted?1:0},e.progress=function(s,i){return arguments.length?this.totalTime(this.duration()*(this._yoyo&&!(this.iteration()&1)?1-s:s)+qs(this),i):this.duration()?Math.min(1,this._time/this._dur):this.rawTime()>0?1:0},e.iteration=function(s,i){var a=this.duration()+this._rDelay;return arguments.length?this.totalTime(this._time+(s-1)*a,i):this._repeat?ht(this._tTime,a)+1:1},e.timeScale=function(s,i){if(!arguments.length)return this._rts===-z?0:this._rts;if(this._rts===s)return this;var a=this.parent&&this._ts?nn(this.parent._time,this):this._tTime;return this._rts=+s||0,this._ts=this._ps||s===-z?0:this._rts,this.totalTime(Bt(-Math.abs(this._delay),this.totalDuration(),a),i!==!1),on(this),Va(this)},e.paused=function(s){if(!arguments.length)return this._ps;if(this._ps!==s)if(this._ps=s,s)this._pTime=this._tTime||Math.max(-this._delay,this.rawTime()),this._ts=this._act=0;else mt(),this._ts=this._rts,this.totalTime(this.parent&&!this.parent.smoothChildTiming?this.rawTime():this._tTime||this._pTime,this.progress()===1&&Math.abs(this._zTime)!==z&&(this._tTime-=z));return this},e.startTime=function(s){if(arguments.length){this._start=U(s);var i=this.parent||this._dp;return i&&(i._sort||!this.parent)&&Ae(i,this,this._start-this._delay),this}return this._start},e.endTime=function(s){return this._start+(fe(s)?this.totalDuration():this.duration())/Math.abs(this._ts||1)},e.rawTime=function(s){var i=this.parent||this._dp;return!i?this._tTime:s&&(!this._ts||this._repeat&&this._time&&this.totalProgress()<1)?this._tTime%(this._dur+this._rDelay):!this._ts?this._tTime:nn(i.rawTime(s),this)},e.revert=function(s){if(s===void 0)s=qa;var i=ie;if(ie=s,Wn(this))this.timeline&&this.timeline.revert(s),this.totalTime(-0.01,s.suppressEvents);return this.data!=="nested"&&s.kill!==!1&&this.kill(),ie=i,this},e.globalTime=function(s){var i=this,a=arguments.length?s:i.rawTime();while(i)a=i._start+a/(Math.abs(i._ts)||1),i=i._dp;return!this.parent&&this._sat?this._sat.globalTime(s):a},e.repeat=function(s){if(arguments.length)return this._repeat=s===1/0?-2:s,Hs(this);return this._repeat===-2?1/0:this._repeat},e.repeatDelay=function(s){if(arguments.length){var i=this._time;return this._rDelay=s,Hs(this),i?this.time(i):this}return this._rDelay},e.yoyo=function(s){if(arguments.length)return this._yoyo=s,this;return this._yoyo},e.seek=function(s,i){return this.totalTime(ke(this,s),fe(i))},e.restart=function(s,i){return this.play().totalTime(s?-this._delay:0,fe(i)),this._dur||(this._zTime=-z),this},e.play=function(s,i){return s!=null&&this.seek(s,i),this.reversed(!1).paused(!1)},e.reverse=function(s,i){return s!=null&&this.seek(s||this.totalDuration(),i),this.reversed(!0).paused(!1)},e.pause=function(s,i){return s!=null&&this.seek(s,i),this.paused(!0)},e.resume=function(){return this.paused(!1)},e.reversed=function(s){if(arguments.length)return!!s!==this.reversed()&&this.timeScale(-this._rts||(s?-z:0)),this;return this._rts<0},e.invalidate=function(){return this._initted=this._act=0,this._zTime=-z,this},e.isActive=function(){var s=this.parent||this._dp,i=this._start,a;return!!(!s||this._ts&&this._initted&&s.isActive()&&(a=s.rawTime(!0))>=i&&a<this.endTime(!0)-z)},e.eventCallback=function(s,i,a){var r=this.vars;if(arguments.length>1){if(!i)delete r[s];else r[s]=i,a&&(r[s+"Params"]=a),s==="onUpdate"&&(this._onUpdate=i);return this}return r[s]},e.then=function(s){var i=this,a=i._prom;return new Promise(function(r){var o=K(s)?s:ti,c=function(){var p=i.then;i.then=null,a&&a(),K(o)&&(o=o(i))&&(o.then||o===i)&&(i.then=p),r(o),i.then=p};if(i._initted&&i.totalProgress()===1&&i._ts>=0||!i._tTime&&i._ts<0)c();else i._prom=c})},e.kill=function(){Et(this)},n}();ge(Ft.prototype,{_time:0,_start:0,_end:0,_tTime:0,_tDur:0,_dirty:0,_repeat:0,_yoyo:!1,parent:null,_initted:!1,_rDelay:0,_ts:1,_dp:0,ratio:0,_zTime:-z,_prom:0,_ps:!1,_rts:1});var re=function(n){Ws(e,n);function e(s,i){var a;if(s===void 0)s={};return a=n.call(this,s)||this,a.labels={},a.smoothChildTiming=!!s.smoothChildTiming,a.autoRemoveChildren=!!s.autoRemoveChildren,a._sort=fe(s.sortChildren),j&&Ae(s.parent||j,Oe(a),i),s.reversed&&a.reverse(),s.paused&&a.paused(!0),s.scrollTrigger&&ii(Oe(a),s.scrollTrigger),a}var t=e.prototype;return t.to=function(i,a,r){return Mt(0,arguments,this),this},t.from=function(i,a,r){return Mt(1,arguments,this),this},t.fromTo=function(i,a,r,o){return Mt(2,arguments,this),this},t.set=function(i,a,r){return a.duration=0,a.parent=this,Ct(a).repeatDelay||(a.repeat=0),a.immediateRender=!!a.immediateRender,new J(i,a,ke(this,r),1),this},t.call=function(i,a,r){return Ae(this,J.delayedCall(0,i,a),r)},t.staggerTo=function(i,a,r,o,c,u,p){return r.duration=a,r.stagger=r.stagger||o,r.onComplete=u,r.onCompleteParams=p,r.parent=this,new J(i,r,ke(this,c)),this},t.staggerFrom=function(i,a,r,o,c,u,p){return r.runBackwards=1,Ct(r).immediateRender=fe(r.immediateRender),this.staggerTo(i,a,r,o,c,u,p)},t.staggerFromTo=function(i,a,r,o,c,u,p,f){return o.startAt=r,Ct(o).immediateRender=fe(o.immediateRender),this.staggerTo(i,a,o,c,u,p,f)},t.render=function(i,a,r){var o=this._time,c=this._dirty?this.totalDuration():this._tDur,u=this._dur,p=i<=0?0:U(i),f=this._zTime<0!==i<0&&(this._initted||!u),m,g,_,h,v,w,y,k,S,b,P,x;if(this!==j&&p>c&&i>=0&&(p=c),p!==this._tTime||r||f){if(o!==this._time&&u)p+=this._time-o,i+=this._time-o;if(m=p,S=this._start,k=this._ts,w=!k,f)u||(o=this._zTime),(i||!a)&&(this._zTime=i);if(this._repeat){if(P=this._yoyo,v=u+this._rDelay,this._repeat<-1&&i<0)return this.totalTime(v*100+i,a,r);if(m=U(p%v),p===c)h=this._repeat,m=u;else{if(b=U(p/v),h=~~b,h&&h===b)m=u,h--;m>u&&(m=u)}if(b=ht(this._tTime,v),!o&&this._tTime&&b!==h&&this._tTime-b*v-this._dur<=0&&(b=h),P&&h&1)m=u-m,x=1;if(h!==b&&!this._lock){var R=P&&b&1,T=R===(P&&h&1);if(h<b&&(R=!R),o=R?0:p%u?u:p,this._lock=1,this.render(o||(x?0:U(h*v)),a,!u)._lock=0,this._tTime=p,!a&&this.parent&&be(this,"onRepeat"),this.vars.repeatRefresh&&!x)this.invalidate()._lock=1,b=h;if(o&&o!==this._time||w!==!this._ts||this.vars.onRepeat&&!this.parent&&!this._act)return this;if(u=this._dur,c=this._tDur,T)this._lock=2,o=R?u:-0.0001,this.render(o,!0),this.vars.repeatRefresh&&!x&&this.invalidate();if(this._lock=0,!this._ts&&!w)return this}}if(this._hasPause&&!this._forcing&&this._lock<2){if(y=Ya(this,U(o),U(m)),y)p-=m-(m=y._start)}if(this._tTime=p,this._time=m,this._act=!!k,!this._initted)this._onUpdate=this.vars.onUpdate,this._initted=1,this._zTime=i,o=0;if(!o&&p&&u&&!a&&!b){if(be(this,"onStart"),this._tTime!==p)return this}if(m>=o&&i>=0){g=this._first;while(g){if(_=g._next,(g._act||m>=g._start)&&g._ts&&y!==g){if(g.parent!==this)return this.render(i,a,r);if(g.render(g._ts>0?(m-g._start)*g._ts:(g._dirty?g.totalDuration():g._tDur)+(m-g._start)*g._ts,a,r),m!==this._time||!this._ts&&!w){y=0,_&&(p+=this._zTime=-z);break}}g=_}}else{g=this._last;var M=i<0?i:m;while(g){if(_=g._prev,(g._act||M<=g._end)&&g._ts&&y!==g){if(g.parent!==this)return this.render(i,a,r);if(g.render(g._ts>0?(M-g._start)*g._ts:(g._dirty?g.totalDuration():g._tDur)+(M-g._start)*g._ts,a,r||ie&&Wn(g)),m!==this._time||!this._ts&&!w){y=0,_&&(p+=this._zTime=M?-z:z);break}}g=_}}if(y&&!a){if(this.pause(),y.render(m>=o?0:-z)._zTime=m>=o?1:-1,this._ts)return this._start=S,on(this),this.render(i,a,r)}if(this._onUpdate&&!a&&be(this,"onUpdate",!0),p===c&&this._tTime>=this.totalDuration()||!p&&o){if(S===this._start||Math.abs(k)!==Math.abs(this._ts)){if(!this._lock){if((i||!u)&&(p===c&&this._ts>0||!p&&this._ts<0)&&qe(this,1),!a&&!(i<0&&!o)&&(p||o||!c))be(this,p===c&&i>=0?"onComplete":"onReverseComplete",!0),this._prom&&!(p<c&&this.timeScale()>0)&&this._prom()}}}}return this},t.add=function(i,a){var r=this;if(Le(a)||(a=ke(this,a,i)),!(i instanceof Ft)){if(oe(i))return i.forEach(function(o){return r.add(o,a)}),this;if(ne(i))return this.addLabel(i,a);if(K(i))i=J.delayedCall(0,i);else return this}return this!==i?Ae(this,i,a):this},t.getChildren=function(i,a,r,o){if(i===void 0)i=!0;if(a===void 0)a=!0;if(r===void 0)r=!0;if(o===void 0)o=-Se;var c=[],u=this._first;while(u){if(u._start>=o)if(u instanceof J)a&&c.push(u);else r&&c.push(u),i&&c.push.apply(c,u.getChildren(!0,a,r));u=u._next}return c},t.getById=function(i){var a=this.getChildren(1,1,1),r=a.length;while(r--)if(a[r].vars.id===i)return a[r]},t.remove=function(i){if(ne(i))return this.removeLabel(i);if(K(i))return this.killTweensOf(i);if(i.parent===this&&zt(this,i),i===this._recent)this._recent=this._last;return Je(this)},t.totalTime=function(i,a){if(!arguments.length)return this._tTime;if(this._forcing=1,!this._dp&&this._ts)this._start=U(he.time-(this._ts>0?i/this._ts:(this.totalDuration()-i)/-this._ts));return n.prototype.totalTime.call(this,i,a),this._forcing=0,this},t.addLabel=function(i,a){return this.labels[i]=ke(this,a),this},t.removeLabel=function(i){return delete this.labels[i],this},t.addPause=function(i,a,r){var o=J.delayedCall(0,a||It,r);return o.data="isPause",this._hasPause=1,Ae(this,o,ke(this,i))},t.removePause=function(i){var a=this._first;i=ke(this,i);while(a){if(a._start===i&&a.data==="isPause")qe(a);a=a._next}},t.killTweensOf=function(i,a,r){var o=this.getTweensOf(i,r),c=o.length;while(c--)Fe!==o[c]&&o[c].kill(i,a);return this},t.getTweensOf=function(i,a){var r=[],o=xe(i),c=this._first,u=Le(a),p;while(c){if(c instanceof J){if(Ha(c._targets,o)&&(u?(!Fe||c._initted&&c._ts)&&c.globalTime(0)<=a&&c.globalTime(c.totalDuration())>a:!a||c.isActive()))r.push(c)}else if((p=c.getTweensOf(o,a)).length)r.push.apply(r,p);c=c._next}return r},t.tweenTo=function(i,a){a=a||{};var r=this,o=ke(r,i),c=a,{startAt:u,onStart:p,onStartParams:f,immediateRender:m}=c,g,_=J.to(r,ge({ease:a.ease||"none",lazy:!1,immediateRender:!1,time:o,overwrite:"auto",duration:a.duration||Math.abs((o-(u&&"time"in u?u.time:r._time))/r.timeScale())||z,onStart:function(){if(r.pause(),!g){var v=a.duration||Math.abs((o-(u&&"time"in u?u.time:r._time))/r.timeScale());_._dur!==v&&ft(_,v,0,1).render(_._time,!0,!0),g=1}p&&p.apply(_,f||[])}},a));return m?_.render(0):_},t.tweenFromTo=function(i,a,r){return this.tweenTo(a,ge({startAt:{time:ke(this,i)}},r))},t.recent=function(){return this._recent},t.nextLabel=function(i){if(i===void 0)i=this._time;return Us(this,ke(this,i))},t.previousLabel=function(i){if(i===void 0)i=this._time;return Us(this,ke(this,i),1)},t.currentLabel=function(i){return arguments.length?this.seek(i,!0):this.previousLabel(this._time+z)},t.shiftChildren=function(i,a,r){if(r===void 0)r=0;var o=this._first,c=this.labels,u;i=U(i);while(o){if(o._start>=r)o._start+=i,o._end+=i;o=o._next}if(a){for(u in c)if(c[u]>=r)c[u]+=i}return Je(this)},t.invalidate=function(i){var a=this._first;this._lock=0;while(a)a.invalidate(i),a=a._next;return n.prototype.invalidate.call(this,i)},t.clear=function(i){if(i===void 0)i=!0;var a=this._first,r;while(a)r=a._next,this.remove(a),a=r;return this._dp&&(this._time=this._tTime=this._pTime=0),i&&(this.labels={}),Je(this)},t.totalDuration=function(i){var a=0,r=this,o=r._last,c=Se,u,p,f;if(arguments.length)return r.timeScale((r._repeat<0?r.duration():r.totalDuration())/(r.reversed()?-i:i));if(r._dirty){f=r.parent;while(o){if(u=o._prev,o._dirty&&o.totalDuration(),p=o._start,p>c&&r._sort&&o._ts&&!r._lock)r._lock=1,Ae(r,o,p-o._delay,1)._lock=0;else c=p;if(p<0&&o._ts){if(a-=p,!f&&!r._dp||f&&f.smoothChildTiming)r._start+=U(p/r._ts),r._time-=p,r._tTime-=p;r.shiftChildren(-p,!1,-1/0),c=0}o._end>a&&o._ts&&(a=o._end),o=u}ft(r,r===j&&r._time>a?r._time:a,1,1),r._dirty=0}return r._tDur},e.updateRoot=function(i){if(j._ts)Zs(j,nn(i,j)),Js=he.frame;if(he.frame>=zs){zs+=me.autoSleep||120;var a=j._first;if(!a||!a._ts){if(me.autoSleep&&he._listeners.length<2){while(a&&!a._ts)a=a._next;a||he.sleep()}}}},e}(Ft);ge(re.prototype,{_lock:0,_hasPause:0,_forcing:0});var pr=function(e,t,s,i,a,r,o){var c=new ce(this._pt,e,t,0,1,Zn,null,a),u=0,p=0,f,m,g,_,h,v,w,y;if(c.b=s,c.e=i,s+="",i+="",w=~i.indexOf("random("))i=gt(i);if(r)y=[s,i],r(y,e,t),s=y[0],i=y[1];m=s.match(yn)||[];while(f=yn.exec(i)){if(_=f[0],h=i.substring(u,f.index),g)g=(g+1)%5;else if(h.substr(-5)==="rgba(")g=1;if(_!==m[p++])v=parseFloat(m[p-1])||0,c._pt={_next:c._pt,p:h||p===1?h:",",s:v,c:_.charAt(1)==="="?nt(v,_)-v:parseFloat(_)-v,m:g&&g<4?Math.round:0},u=yn.lastIndex}if(c.c=u<i.length?i.substring(u,i.length):"",c.fp=o,Bn.test(i)||w)c.e=0;return this._pt=c,c},Yn=function(e,t,s,i,a,r,o,c,u,p){K(i)&&(i=i(a||0,e,r));var f=e[t],m=s!=="get"?s:!K(f)?f:u?e[t.indexOf("set")||!K(e["get"+t.substr(3)])?t:"get"+t.substr(3)](u):e[t](),g=!K(f)?Jn:u?_r:yi,_;if(ne(i)){if(~i.indexOf("random("))i=gt(i);if(i.charAt(1)==="="){if(_=nt(m,i)+(ae(m)||0),_||_===0)i=_}}if(!p||m!==i||Ln){if(!isNaN(m*i)&&i!=="")return _=new ce(this._pt,e,t,+m||0,i-(m||0),typeof f==="boolean"?br:wi,0,g),u&&(_.fp=u),o&&_.modifier(o,this,e),this._pt=_;return!f&&!(t in e)&&rn(t,i),pr.call(this,e,t,m,i,g,c||me.stringFilter,u)}},hr=function(e,t,s,i,a){if(K(e)&&(e=Ot(e,a,t,s,i)),!Ee(e)||e.style&&e.nodeType||oe(e)||Ks(e))return ne(e)?Ot(e,a,t,s,i):e;var r={},o;for(o in e)r[o]=Ot(e[o],a,t,s,i);return r},Xn=function(e,t,s,i,a,r){var o,c,u,p;if(pe[e]&&(o=new pe[e]).init(a,o.rawVars?t[e]:hr(t[e],i,a,r,s),s,i,r)!==!1){if(s._pt=c=new ce(s._pt,a,e,0,1,o.render,o,0,o.priority),s!==ut){u=s._ptLookup[s._targets.indexOf(a)],p=o._props.length;while(p--)u[o._props[p]]=c}}return o},Fe,Ln,Qn=function n(e,t,s){var i=e.vars,{ease:a,startAt:r,immediateRender:o,lazy:c,onUpdate:u,runBackwards:p,yoyoEase:f,keyframes:m,autoRevert:g}=i,{_dur:_,_startAt:h,_targets:v,parent:w}=e,y=w&&w.data==="nested"?w.vars.targets:v,k=e._overwrite==="auto"&&!Nn,S=e.timeline,b=i.easeReverse||f,P,x,R,T,M,X,W,q,G,se,te,Q,$e;if(S&&(!m||!a)&&(a="none"),e._ease=Ze(a,Dt.ease),e._rEase=b&&(Ze(b)||e._ease),e._from=!S&&!!i.runBackwards,e._from)e.ratio=1;if(!S||m&&!i.stagger){if(q=v[0]?Be(v[0]).harness:0,Q=q&&i[q.prop],P=tn(i,Hn),h)h._zTime<0&&h.progress(1),t<0&&p&&o&&!g?h.render(-1,!0):h.revert(p&&_?Xt:Ba),h._lazy=0;if(r){if(qe(e._startAt=J.set(v,ge({data:"isStart",overwrite:!1,parent:w,immediateRender:!0,lazy:!h&&fe(c),startAt:null,delay:0,onUpdate:u&&function(){return be(e,"onUpdate")},stagger:0},r))),e._startAt._dp=0,e._startAt._sat=e,t<0&&(ie||!o&&!g)&&e._startAt.revert(Xt),o){if(_&&t<=0&&s<=0){t&&(e._zTime=t);return}}}else if(p&&_){if(!h){if(t&&(o=!1),R=ge({overwrite:!1,data:"isFromStart",lazy:o&&!h&&fe(c),immediateRender:o,stagger:0,parent:w},P),Q&&(R[q.prop]=Q),qe(e._startAt=J.set(v,R)),e._startAt._dp=0,e._startAt._sat=e,t<0&&(ie?e._startAt.revert(Xt):e._startAt.render(-1,!0)),e._zTime=t,!o)n(e._startAt,z,z);else if(!t)return}}e._pt=e._ptCache=0,c=_&&fe(c)||c&&!_;for(x=0;x<v.length;x++){if(M=v[x],W=M._gsap||jn(v)[x]._gsap,e._ptLookup[x]=se={},En[W.id]&&ze.length&&en(),te=y===v?x:y.indexOf(M),q&&(G=new q).init(M,Q||P,e,te,y)!==!1)e._pt=T=new ce(e._pt,M,G.name,0,1,G.render,G,0,G.priority),G._props.forEach(function(ct){se[ct]=T}),G.priority&&(X=1);if(!q||Q)for(R in P)if(pe[R]&&(G=Xn(R,P,e,te,M,y)))G.priority&&(X=1);else se[R]=T=Yn.call(e,M,R,"get",P[R],te,y,0,i.stringFilter);if(e._op&&e._op[x]&&e.kill(M,e._op[x]),k&&e._pt)Fe=e,j.killTweensOf(M,se,e.globalTime(t)),$e=!e.parent,Fe=0;e._pt&&c&&(En[W.id]=1)}X&&ts(e),e._onInit&&e._onInit(e)}e._onUpdate=u,e._initted=(!e._op||e._pt)&&!$e,m&&t<=0&&S.render(Se,!0,!0)},fr=function(e,t,s,i,a,r,o,c){var u=(e._pt&&e._ptCache||(e._ptCache={}))[t],p,f,m,g;if(!u){u=e._ptCache[t]=[],m=e._ptLookup,g=e._targets.length;while(g--){if(p=m[g][t],p&&p.d&&p.d._pt){p=p.d._pt;while(p&&p.p!==t&&p.fp!==t)p=p._next}if(!p)return Ln=1,e.vars[t]="+=0",Qn(e,o),Ln=0,c?Lt(t+" not eligible for reset. Try splitting into individual properties"):1;u.push(p)}}g=u.length;while(g--)f=u[g],p=f._pt||f,p.s=(i||i===0)&&!a?i:p.s+(i||0)+r*p.c,p.c=s-p.s,f.e&&(f.e=Y(s)+ae(f.e)),f.b&&(f.b=p.s+ae(f.b))},mr=function(e,t){var s=e[0]?Be(e[0]).harness:0,i=s&&s.aliases,a,r,o,c;if(!i)return t;a=pt({},t);for(r in i)if(r in a){c=i[r].split(","),o=c.length;while(o--)a[c[o]]=a[r]}return a},gr=function(e,t,s,i){var a=t.ease||i||"power1.inOut",r,o;if(oe(t))o=s[e]||(s[e]=[]),t.forEach(function(c,u){return o.push({t:u/(t.length-1)*100,v:c,e:a})});else for(r in t)o=s[r]||(s[r]=[]),r==="ease"||o.push({t:parseFloat(e),v:t[r],e:a})},Ot=function(e,t,s,i,a){return K(e)?e.call(t,s,i,a):ne(e)&&~e.indexOf("random(")?gt(e):e},vi=Un+"repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,easeReverse,autoRevert",bi={};de(vi+",id,stagger,delay,duration,paused,scrollTrigger",function(n){return bi[n]=1});var J=function(n){Ws(e,n);function e(s,i,a,r){var o;if(typeof i==="number")a.duration=i,i=a,a=null;o=n.call(this,r?i:Ct(i))||this;var c=o.vars,{duration:u,delay:p,immediateRender:f,stagger:m,overwrite:g,keyframes:_,defaults:h,scrollTrigger:v}=c,w=i.parent||j,y=(oe(s)||Ks(s)?Le(s[0]):("length"in i))?[s]:xe(s),k,S,b,P,x,R,T,M;if(o._targets=y.length?jn(y):Lt("GSAP target "+s+" not found. https://gsap.com",!me.nullTargetWarn)||[],o._ptLookup=[],o._overwrite=g,_||m||Yt(u)||Yt(p)){i=o.vars;var X=i.easeReverse||i.yoyoEase;if(k=o.timeline=new re({data:"nested",defaults:h||{},targets:w&&w.data==="nested"?w.vars.targets:y}),k.kill(),k.parent=k._dp=Oe(o),k._start=0,m||Yt(u)||Yt(p)){if(P=y.length,T=m&&li(m),Ee(m)){for(x in m)if(~vi.indexOf(x))M||(M={}),M[x]=m[x]}for(S=0;S<P;S++){if(b=tn(i,bi),b.stagger=0,X&&(b.easeReverse=X),M&&pt(b,M),R=y[S],b.duration=+Ot(u,Oe(o),S,R,y),b.delay=(+Ot(p,Oe(o),S,R,y)||0)-o._delay,!m&&P===1&&b.delay)o._delay=p=b.delay,o._start+=p,b.delay=0;k.to(R,b,T?T(S,R,y):0),k._ease=L.none}k.duration()?u=p=0:o.timeline=0}else if(_){Ct(ge(k.vars.defaults,{ease:"none"})),k._ease=Ze(_.ease||i.ease||"none");var W=0,q,G,se;if(oe(_))_.forEach(function(te){return k.to(y,te,">")}),k.duration();else{b={};for(x in _)x==="ease"||x==="easeEach"||gr(x,_[x],b,_.easeEach);for(x in b){q=b[x].sort(function(te,Q){return te.t-Q.t}),W=0;for(S=0;S<q.length;S++)G=q[S],se={ease:G.e,duration:(G.t-(S?q[S-1].t:0))/100*u},se[x]=G.v,k.to(y,se,W),W+=se.duration}k.duration()<u&&k.to({},{duration:u-k.duration()})}}u||o.duration(u=k.duration())}else o.timeline=0;if(g===!0&&!Nn)Fe=Oe(o),j.killTweensOf(y),Fe=0;if(Ae(w,Oe(o),a),i.reversed&&o.reverse(),i.paused&&o.paused(!0),f||!u&&!_&&o._start===U(w._time)&&fe(f)&&Wa(Oe(o))&&w.data!=="nested")o._tTime=-z,o.render(Math.max(0,-p)||0);return v&&ii(Oe(o),v),o}var t=e.prototype;return t.render=function(i,a,r){var o=this._time,c=this._tDur,u=this._dur,p=i<0,f=i>c-z&&!p?c:i<z?0:i,m,g,_,h,v,w,y,k;if(!u)Ka(this,i,a,r);else if(f!==this._tTime||!i||r||!this._initted&&this._tTime||this._startAt&&this._zTime<0!==p||this._lazy){if(m=f,k=this.timeline,this._repeat){if(h=u+this._rDelay,this._repeat<-1&&p)return this.totalTime(h*100+i,a,r);if(m=U(f%h),f===c)_=this._repeat,m=u;else if(v=U(f/h),_=~~v,_&&_===v)m=u,_--;else if(m>u)m=u;if(w=this._yoyo&&_&1,w)m=u-m;if(v=ht(this._tTime,h),m===o&&!r&&this._initted&&_===v)return this._tTime=f,this;if(_!==v){if(this.vars.repeatRefresh&&!w&&!this._lock&&m!==h&&this._initted)this._lock=r=1,this.render(U(h*_),!0).invalidate()._lock=0}}if(!this._initted){if(ai(this,p?i:m,r,a,f))return this._tTime=0,this;if(o!==this._time&&!(r&&this.vars.repeatRefresh&&_!==v))return this;if(u!==this._dur)return this.render(i,a,r)}if(this._rEase){var S=m<o;if(S!==this._inv){var b=S?o:u-o;if(this._inv=S,this._from)this.ratio=1-this.ratio;this._invRatio=this.ratio,this._invTime=o,this._invRecip=b?(S?-1:1)/b:0,this._invScale=S?-this.ratio:1-this.ratio,this._invEase=S?this._rEase:this._ease}this.ratio=y=this._invRatio+this._invScale*this._invEase((m-this._invTime)*this._invRecip)}else this.ratio=y=this._ease(m/u);if(this._from)this.ratio=y=1-y;if(this._tTime=f,this._time=m,!this._act&&this._ts)this._act=1,this._lazy=0;if(!o&&f&&!a&&!v){if(be(this,"onStart"),this._tTime!==f)return this}g=this._pt;while(g)g.r(y,g.d),g=g._next;if(k&&k.render(i<0?i:k._dur*k._ease(m/this._dur),a,r)||this._startAt&&(this._zTime=i),this._onUpdate&&!a)p&&Pn(this,i,a,r),be(this,"onUpdate");if(this._repeat&&_!==v&&this.vars.onRepeat&&!a&&this.parent&&be(this,"onRepeat"),(f===this._tDur||!f)&&this._tTime===f){if(p&&!this._onUpdate&&Pn(this,i,!0,!0),(i||!u)&&(f===this._tDur&&this._ts>0||!f&&this._ts<0)&&qe(this,1),!a&&!(p&&!o)&&(f||o||w))be(this,f===c?"onComplete":"onReverseComplete",!0),this._prom&&!(f<c&&this.timeScale()>0)&&this._prom()}}return this},t.targets=function(){return this._targets},t.invalidate=function(i){return(!i||!this.vars.runBackwards)&&(this._startAt=0),this._pt=this._op=this._onUpdate=this._lazy=this.ratio=0,this._ptLookup=[],this.timeline&&this.timeline.invalidate(i),n.prototype.invalidate.call(this,i)},t.resetTo=function(i,a,r,o,c){Nt||he.wake(),this._ts||this.play();var u=Math.min(this._dur,(this._dp._time-this._start)*this._ts),p;if(this._initted||Qn(this,u),p=this._ease(u/this._dur),fr(this,i,a,r,o,p,u,c))return this.resetTo(i,a,r,o,1);return ln(this,0),this.parent||ni(this._dp,this,"_first","_last",this._dp._sort?"_start":0),this.render(0)},t.kill=function(i,a){if(a===void 0)a="all";if(!i&&(!a||a==="all"))return this._lazy=this._pt=0,this.parent?Et(this):this.scrollTrigger&&this.scrollTrigger.kill(!!ie),this;if(this.timeline){var r=this.timeline.totalDuration();return this.timeline.killTweensOf(i,a,Fe&&Fe.vars.overwrite!==!0)._first||Et(this),this.parent&&r!==this.timeline.totalDuration()&&ft(this,this._dur*this.timeline._tDur/r,0,1),this}var o=this._targets,c=i?xe(i):o,u=this._ptLookup,p=this._pt,f,m,g,_,h,v,w;if((!a||a==="all")&&ja(o,c))return a==="all"&&(this._pt=0),Et(this);if(f=this._op=this._op||[],a!=="all"){if(ne(a))h={},de(a,function(y){return h[y]=1}),a=h;a=mr(o,a)}w=o.length;while(w--)if(~c.indexOf(o[w])){if(m=u[w],a==="all")f[w]=a,_=m,g={};else g=f[w]=f[w]||{},_=a;for(h in _){if(v=m&&m[h],v){if(!("kill"in v.d)||v.d.kill(h)===!0)zt(this,v,"_pt");delete m[h]}if(g!=="all")g[h]=1}}return this._initted&&!this._pt&&p&&Et(this),this},e.to=function(i,a){return new e(i,a,arguments[2])},e.from=function(i,a){return Mt(1,arguments)},e.delayedCall=function(i,a,r,o){return new e(a,0,{immediateRender:!1,lazy:!1,overwrite:!1,delay:i,onComplete:a,onReverseComplete:a,onCompleteParams:r,onReverseCompleteParams:r,callbackScope:o})},e.fromTo=function(i,a,r){return Mt(2,arguments)},e.set=function(i,a){return a.duration=0,a.repeatDelay||(a.repeat=0),new e(i,a)},e.killTweensOf=function(i,a,r){return j.killTweensOf(i,a,r)},e}(Ft);ge(J.prototype,{_targets:[],_lazy:0,_startAt:0,_op:0,_onInit:0});de("staggerTo,staggerFrom,staggerFromTo",function(n){J[n]=function(){var e=new re,t=Mn.call(arguments,0);return t.splice(n==="staggerFromTo"?5:4,0,0),e[n].apply(e,t)}});var Jn=function(e,t,s){return e[t]=s},yi=function(e,t,s){return e[t](s)},_r=function(e,t,s,i){return e[t](i.fp,s)},vr=function(e,t,s){return e.setAttribute(t,s)},dn=function(e,t){return K(e[t])?yi:an(e[t])&&e.setAttribute?vr:Jn},wi=function(e,t){return t.set(t.t,t.p,Math.round((t.s+t.c*e)*1e6)/1e6,t)},br=function(e,t){return t.set(t.t,t.p,!!(t.s+t.c*e),t)},Zn=function(e,t){var s=t._pt,i="";if(!e&&t.b)i=t.b;else if(e===1&&t.e)i=t.e;else{while(s)i=s.p+(s.m?s.m(s.s+s.c*e):Math.round((s.s+s.c*e)*1e4)/1e4)+i,s=s._next;i+=t.c}t.set(t.t,t.p,i,t)},es=function(e,t){var s=t._pt;while(s)s.r(e,s.d),s=s._next},yr=function(e,t,s,i){var a=this._pt,r;while(a)r=a._next,a.p===i&&a.modifier(e,t,s),a=r},wr=function(e){var t=this._pt,s,i;while(t){if(i=t._next,t.p===e&&!t.op||t.op===e)zt(this,t,"_pt");else if(!t.dep)s=1;t=i}return!s},$r=function(e,t,s,i){i.mSet(e,t,i.m.call(i.tween,s,i.mt),i)},ts=function(e){var t=e._pt,s,i,a,r;while(t){s=t._next,i=a;while(i&&i.pr>t.pr)i=i._next;if(t._prev=i?i._prev:r)t._prev._next=t;else a=t;if(t._next=i)i._prev=t;else r=t;t=s}e._pt=a},ce=function(){function n(t,s,i,a,r,o,c,u,p){if(this.t=s,this.s=a,this.c=r,this.p=i,this.r=o||wi,this.d=c||this,this.set=u||Jn,this.pr=p||0,this._next=t,t)t._prev=this}var e=n.prototype;return e.modifier=function(s,i,a){this.mSet=this.mSet||this.set,this.set=$r,this.m=s,this.mt=a,this.tween=i},n}();de(Un+"parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger,easeReverse",function(n){return Hn[n]=1});ye.TweenMax=ye.TweenLite=J;ye.TimelineLite=ye.TimelineMax=re;j=new re({sortChildren:!1,defaults:Dt,autoRemoveChildren:!0,id:"root",smoothChildTiming:!0});me.stringFilter=Gn;var et=[],Jt={},kr=[],Vs=0,Sr=0,xn=function(e){return(Jt[e]||kr).map(function(t){return t()})},In=function(){var e=Date.now(),t=[];if(e-Vs>2)xn("matchMediaInit"),et.forEach(function(s){var{queries:i,conditions:a}=s,r,o,c,u;for(o in i)if(r=Re.matchMedia(i[o]).matches,r&&(c=1),r!==a[o])a[o]=r,u=1;if(u)s.revert(),c&&t.push(s)}),xn("matchMediaRevert"),t.forEach(function(s){return s.onMatch(s,function(i){return s.add(null,i)})}),Vs=e,xn("matchMedia")},$i=function(){function n(t,s){this.selector=s&&On(s),this.data=[],this._r=[],this.isReverted=!1,this.id=Sr++,t&&this.add(t)}var e=n.prototype;return e.add=function(s,i,a){if(K(s))a=i,i=s,s=K;var r=this,o=function(){var u=H,p=r.selector,f;return u&&u!==r&&u.data.push(r),a&&(r.selector=On(a)),H=r,f=i.apply(r,arguments),K(f)&&r._r.push(f),H=u,r.selector=p,r.isReverted=!1,f};return r.last=o,s===K?o(r,function(c){return r.add(null,c)}):s?r[s]=o:o},e.ignore=function(s){var i=H;H=null,s(this),H=i},e.getTweens=function(){var s=[];return this.data.forEach(function(i){return i instanceof n?s.push.apply(s,i.getTweens()):i instanceof J&&!(i.parent&&i.parent.data==="nested")&&s.push(i)}),s},e.clear=function(){this._r.length=this.data.length=0},e.kill=function(s,i){var a=this;if(s)(function(){var o=a.getTweens(),c=a.data.length,u;while(c--)if(u=a.data[c],u.data==="isFlip")u.revert(),u.getChildren(!0,!0,!1).forEach(function(p){return o.splice(o.indexOf(p),1)});o.map(function(p){return{g:p._dur||p._delay||p._sat&&!p._sat.vars.immediateRender?p.globalTime(0):-1/0,t:p}}).sort(function(p,f){return f.g-p.g||-1/0}).forEach(function(p){return p.t.revert(s)}),c=a.data.length;while(c--)if(u=a.data[c],u instanceof re){if(u.data!=="nested")u.scrollTrigger&&u.scrollTrigger.revert(),u.kill()}else!(u instanceof J)&&u.revert&&u.revert(s);a._r.forEach(function(p){return p(s,a)}),a.isReverted=!0})();else this.data.forEach(function(o){return o.kill&&o.kill()});if(this.clear(),i){var r=et.length;while(r--)et[r].id===this.id&&et.splice(r,1)}},e.revert=function(s){this.kill(s||{})},n}(),xr=function(){function n(t){this.contexts=[],this.scope=t,H&&H.data.push(this)}var e=n.prototype;return e.add=function(s,i,a){Ee(s)||(s={matches:s});var r=new $i(0,a||this.scope),o=r.conditions={},c,u,p;H&&!r.selector&&(r.selector=H.selector),this.contexts.push(r),i=r.add("onMatch",i),r.queries=s;for(u in s)if(u==="all")p=1;else if(c=Re.matchMedia(s[u]),c)et.indexOf(r)<0&&et.push(r),(o[u]=c.matches)&&(p=1),c.addListener?c.addListener(In):c.addEventListener("change",In);return p&&i(r,function(f){return r.add(null,f)}),this},e.revert=function(s){this.kill(s||{})},e.kill=function(s){this.contexts.forEach(function(i){return i.kill(s,!0)})},n}(),sn={registerPlugin:function(){for(var e=arguments.length,t=Array(e),s=0;s<e;s++)t[s]=arguments[s];t.forEach(function(i){return fi(i)})},timeline:function(e){return new re(e)},getTweensOf:function(e,t){return j.getTweensOf(e,t)},getProperty:function(e,t,s,i){ne(e)&&(e=xe(e)[0]);var a=Be(e||{}).get,r=s?ti:ei;return s==="native"&&(s=""),!e?e:!t?function(o,c,u){return r((pe[o]&&pe[o].get||a)(e,o,c,u))}:r((pe[t]&&pe[t].get||a)(e,t,s,i))},quickSetter:function(e,t,s){if(e=xe(e),e.length>1){var i=e.map(function(p){return le.quickSetter(p,t,s)}),a=i.length;return function(p){var f=a;while(f--)i[f](p)}}e=e[0]||{};var r=pe[t],o=Be(e),c=o.harness&&(o.harness.aliases||{})[t]||t,u=r?function(p){var f=new r;ut._pt=0,f.init(e,s?p+s:p,ut,0,[e]),f.render(1,f),ut._pt&&es(1,ut)}:o.set(e,c);return r?u:function(p){return u(e,c,s?p+s:p,o,1)}},quickTo:function(e,t,s){var i,a=le.to(e,ge((i={},i[t]="+=0.1",i.paused=!0,i.stagger=0,i),s||{})),r=function(c,u,p){return a.resetTo(t,c,u,p)};return r.tween=a,r},isTweening:function(e){return j.getTweensOf(e,!0).length>0},defaults:function(e){return e&&e.ease&&(e.ease=Ze(e.ease,Dt.ease)),Bs(Dt,e||{})},config:function(e){return Bs(me,e||{})},registerEffect:function(e){var{name:t,effect:s,plugins:i,defaults:a,extendTimeline:r}=e;if((i||"").split(",").forEach(function(o){return o&&!pe[o]&&!ye[o]&&Lt(t+" effect requires "+o+" plugin.")}),wn[t]=function(o,c,u){return s(xe(o),ge(c||{},a),u)},r)re.prototype[t]=function(o,c,u){return this.add(wn[t](o,Ee(c)?c:(u=c)&&{},this),u)}},registerEase:function(e,t){L[e]=Ze(t)},parseEase:function(e,t){return arguments.length?Ze(e,t):L},getById:function(e){return j.getById(e)},exportRoot:function(e,t){if(e===void 0)e={};var s=new re(e),i,a;s.smoothChildTiming=fe(e.smoothChildTiming),j.remove(s),s._dp=0,s._time=s._tTime=j._time,i=j._first;while(i){if(a=i._next,t||!(!i._dur&&i instanceof J&&i.vars.onComplete===i._targets[0]))Ae(s,i,i._start-i._delay);i=a}return Ae(j,s,0),s},context:function(e,t){return e?new $i(e,t):H},matchMedia:function(e){return new xr(e)},matchMediaRefresh:function(){return et.forEach(function(e){var t=e.conditions,s,i;for(i in t)if(t[i])t[i]=!1,s=1;s&&e.revert()})||In()},addEventListener:function(e,t){var s=Jt[e]||(Jt[e]=[]);~s.indexOf(t)||s.push(t)},removeEventListener:function(e,t){var s=Jt[e],i=s&&s.indexOf(t);i>=0&&s.splice(i,1)},utils:{wrap:nr,wrapYoyo:sr,distribute:li,random:ci,snap:di,normalize:tr,getUnit:ae,clamp:Qa,splitColor:mi,toArray:xe,selector:On,mapRange:pi,pipe:Za,unitize:er,interpolate:ir,shuffle:oi},install:Xs,effects:wn,ticker:he,updateRoot:re.updateRoot,plugins:pe,globalTimeline:j,core:{PropTween:ce,globals:Qs,Tween:J,Timeline:re,Animation:Ft,getCache:Be,_removeLinkedListItem:zt,reverting:function(){return ie},context:function(e){if(e&&H)H.data.push(e),e._ctx=H;return H},suppressOverwrites:function(e){return Nn=e}}};de("to,from,fromTo,delayedCall,set,killTweensOf",function(n){return sn[n]=J[n]});he.add(re.updateRoot);ut=sn.to({},{duration:0});var Tr=function(e,t){var s=e._pt;while(s&&s.p!==t&&s.op!==t&&s.fp!==t)s=s._next;return s},Rr=function(e,t){var s=e._targets,i,a,r;for(i in t){a=s.length;while(a--)if(r=e._ptLookup[a][i],r&&(r=r.d)){if(r._pt)r=Tr(r,i);r&&r.modifier&&r.modifier(t[i],e,s[a],i)}}},Tn=function(e,t){return{name:e,headless:1,rawVars:1,init:function(i,a,r){r._onInit=function(o){var c,u;if(ne(a))c={},de(a,function(p){return c[p]=1}),a=c;if(t){c={};for(u in a)c[u]=t(a[u]);a=c}Rr(o,a)}}}},le=sn.registerPlugin({name:"attr",init:function(e,t,s,i,a){var r,o,c;this.tween=s;for(r in t)c=e.getAttribute(r)||"",o=this.add(e,"setAttribute",(c||0)+"",t[r],i,a,0,0,r),o.op=r,o.b=c,this._props.push(r)},render:function(e,t){var s=t._pt;while(s)ie?s.set(s.t,s.p,s.b,s):s.r(e,s.d),s=s._next}},{name:"endArray",headless:1,init:function(e,t){var s=t.length;while(s--)this.add(e,s,e[s]||0,t[s],0,0,0,0,0,1)}},Tn("roundProps",Dn),Tn("modifiers"),Tn("snap",di))||sn;J.version=re.version=le.version="3.15.0";Ys=1;Fn()&&mt();var{Power0:Ar,Power1:Er,Power2:Pr,Power3:Cr,Power4:Mr,Linear:Or,Quad:Dr,Cubic:Lr,Quart:Ir,Quint:Nr,Strong:Fr,Elastic:zr,Back:Br,SteppedEase:qr,Bounce:Hr,Sine:Ur,Expo:jr,Circ:Vr}=L;/*!
 * CSSPlugin 3.15.0
 * https://gsap.com
 *
 * Copyright 2008-2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license
 * @author: Jack Doyle, jack@greensock.com
*/var ki,Ue,vt,os,ot,Wr,Si,ls,Gr=function(){return typeof window<"u"},Ne={},rt=180/Math.PI,bt=Math.PI/180,_t=Math.atan2,xi=1e8,ds=/([A-Z])/g,Kr=/(left|right|width|margin|padding|x)/i,Yr=/[\s,\(]\S/,Pe={autoAlpha:"opacity,visibility",scale:"scaleX,scaleY",alpha:"opacity"},ss=function(e,t){return t.set(t.t,t.p,Math.round((t.s+t.c*e)*1e4)/1e4+t.u,t)},Xr=function(e,t){return t.set(t.t,t.p,e===1?t.e:Math.round((t.s+t.c*e)*1e4)/1e4+t.u,t)},Qr=function(e,t){return t.set(t.t,t.p,e?Math.round((t.s+t.c*e)*1e4)/1e4+t.u:t.b,t)},Jr=function(e,t){return t.set(t.t,t.p,e===1?t.e:e?Math.round((t.s+t.c*e)*1e4)/1e4+t.u:t.b,t)},Zr=function(e,t){var s=t.s+t.c*e;t.set(t.t,t.p,~~(s+(s<0?-0.5:0.5))+t.u,t)},Oi=function(e,t){return t.set(t.t,t.p,e?t.e:t.b,t)},Di=function(e,t){return t.set(t.t,t.p,e!==1?t.b:t.e,t)},eo=function(e,t,s){return e.style[t]=s},to=function(e,t,s){return e.style.setProperty(t,s)},no=function(e,t,s){return e._gsap[t]=s},so=function(e,t,s){return e._gsap.scaleX=e._gsap.scaleY=s},io=function(e,t,s,i,a){var r=e._gsap;r.scaleX=r.scaleY=s,r.renderTransform(a,r)},ao=function(e,t,s,i,a){var r=e._gsap;r[t]=s,r.renderTransform(a,r)},V="transform",_e=V+"Origin",ro=function n(e,t){var s=this,i=this.target,{style:a,_gsap:r}=i;if(e in Ne&&a){if(this.tfm=this.tfm||{},e!=="transform")e=Pe[e]||e,~e.indexOf(",")?e.split(",").forEach(function(o){return s.tfm[o]=Ie(i,o)}):this.tfm[e]=r.x?r[e]:Ie(i,e),e===_e&&(this.tfm.zOrigin=r.zOrigin);else return Pe.transform.split(",").forEach(function(o){return n.call(s,o,t)});if(this.props.indexOf(V)>=0)return;if(r.svg)this.svgo=i.getAttribute("data-svg-origin"),this.props.push(_e,t,"");e=V}(a||t)&&this.props.push(e,t,a[e])},Li=function(e){if(e.translate)e.removeProperty("translate"),e.removeProperty("scale"),e.removeProperty("rotate")},oo=function(){var e=this.props,t=this.target,{style:s,_gsap:i}=t,a,r;for(a=0;a<e.length;a+=3)if(!e[a+1])e[a+2]?s[e[a]]=e[a+2]:s.removeProperty(e[a].substr(0,2)==="--"?e[a]:e[a].replace(ds,"-$1").toLowerCase());else if(e[a+1]===2)t[e[a]](e[a+2]);else t[e[a]]=e[a+2];if(this.tfm){for(r in this.tfm)i[r]=this.tfm[r];if(i.svg)i.renderTransform(),t.setAttribute("data-svg-origin",this.svgo||"");if(a=ls(),(!a||!a.isStart)&&!s[V]){if(Li(s),i.zOrigin&&s[_e])s[_e]+=" "+i.zOrigin+"px",i.zOrigin=0,i.renderTransform();i.uncache=1}}},Ii=function(e,t){var s={target:e,props:[],revert:oo,save:ro};return e._gsap||le.core.getCache(e),t&&e.style&&e.nodeType&&t.split(",").forEach(function(i){return s.save(i)}),s},Ni,is=function(e,t){var s=Ue.createElementNS?Ue.createElementNS((t||"http://www.w3.org/1999/xhtml").replace(/^https/,"http"),e):Ue.createElement(e);return s&&s.style?s:Ue.createElement(e)},we=function n(e,t,s){var i=getComputedStyle(e);return i[t]||i.getPropertyValue(t.replace(ds,"-$1").toLowerCase())||i.getPropertyValue(t)||!s&&n(e,yt(t)||t,1)||""},Ti="O,Moz,ms,Ms,Webkit".split(","),yt=function(e,t,s){var i=t||ot,a=i.style,r=5;if(e in a&&!s)return e;e=e.charAt(0).toUpperCase()+e.substr(1);while(r--&&!(Ti[r]+e in a));return r<0?null:(r===3?"ms":r>=0?Ti[r]:"")+e},as=function(){if(Gr()&&window.document)ki=window,Ue=ki.document,vt=Ue.documentElement,ot=is("div")||{style:{}},Wr=is("div"),V=yt(V),_e=V+"Origin",ot.style.cssText="border-width:0;line-height:0;position:absolute;padding:0",Ni=!!yt("perspective"),ls=le.core.reverting,os=1},Ri=function(e){var t=e.ownerSVGElement,s=is("svg",t&&t.getAttribute("xmlns")||"http://www.w3.org/2000/svg"),i=e.cloneNode(!0),a;i.style.display="block",s.appendChild(i),vt.appendChild(s);try{a=i.getBBox()}catch(r){}return s.removeChild(i),vt.removeChild(s),a},Ai=function(e,t){var s=t.length;while(s--)if(e.hasAttribute(t[s]))return e.getAttribute(t[s])},Fi=function(e){var t,s;try{t=e.getBBox()}catch(i){t=Ri(e),s=1}return t&&(t.width||t.height)||s||(t=Ri(e)),t&&!t.width&&!t.x&&!t.y?{x:+Ai(e,["x","cx","x1"])||0,y:+Ai(e,["y","cy","y1"])||0,width:0,height:0}:t},zi=function(e){return!!(e.getCTM&&(!e.parentNode||e.ownerSVGElement)&&Fi(e))},Ve=function(e,t){if(t){var s=e.style,i;if(t in Ne&&t!==_e)t=V;if(s.removeProperty){if(i=t.substr(0,2),i==="ms"||t.substr(0,6)==="webkit")t="-"+t;s.removeProperty(i==="--"?t:t.replace(ds,"-$1").toLowerCase())}else s.removeAttribute(t)}},je=function(e,t,s,i,a,r){var o=new ce(e._pt,t,s,0,1,r?Di:Oi);return e._pt=o,o.b=i,o.e=a,e._props.push(s),o},Ei={deg:1,rad:1,turn:1},lo={grid:1,flex:1},We=function n(e,t,s,i){var a=parseFloat(s)||0,r=(s+"").trim().substr((a+"").length)||"px",o=ot.style,c=Kr.test(t),u=e.tagName.toLowerCase()==="svg",p=(u?"client":"offset")+(c?"Width":"Height"),f=100,m=i==="px",g=i==="%",_,h,v,w;if(i===r||!a||Ei[i]||Ei[r])return a;if(r!=="px"&&!m&&(a=n(e,t,s,"px")),w=e.getCTM&&zi(e),(g||r==="%")&&(Ne[t]||~t.indexOf("adius")))return _=w?e.getBBox()[c?"width":"height"]:e[p],Y(g?a/_*f:a/100*_);if(o[c?"width":"height"]=f+(m?r:i),h=i!=="rem"&&~t.indexOf("adius")||i==="em"&&e.appendChild&&!u?e:e.parentNode,w)h=(e.ownerSVGElement||{}).parentNode;if(!h||h===Ue||!h.appendChild)h=Ue.body;if(v=h._gsap,v&&g&&v.width&&c&&v.time===he.time&&!v.uncache)return Y(a/v.width*f);else{if(g&&(t==="height"||t==="width")){var y=e.style[t];e.style[t]=f+i,_=e[p],y?e.style[t]=y:Ve(e,t)}else(g||r==="%")&&!lo[we(h,"display")]&&(o.position=we(e,"position")),h===e&&(o.position="static"),h.appendChild(ot),_=ot[p],h.removeChild(ot),o.position="absolute";if(c&&g)v=Be(h),v.time=he.time,v.width=h[p]}return Y(m?_*a/f:_&&a?f/_*a:0)},Ie=function(e,t,s,i){var a;if(os||as(),t in Pe&&t!=="transform"){if(t=Pe[t],~t.indexOf(","))t=t.split(",")[0]}if(Ne[t]&&t!=="transform")a=Ut(e,i),a=t!=="transformOrigin"?a[t]:a.svg?a.origin:un(we(e,_e))+" "+a.zOrigin+"px";else if(a=e.style[t],!a||a==="auto"||i||~(a+"").indexOf("calc("))a=cn[t]&&cn[t](e,t,s)||we(e,t)||Vn(e,t)||(t==="opacity"?1:0);return s&&!~(a+"").trim().indexOf(" ")?We(e,t,a,s)+s:a},co=function(e,t,s,i){if(!s||s==="none"){var a=yt(t,e,1),r=a&&we(e,a,1);if(r&&r!==s)t=a,s=r;else if(t==="borderColor")s=we(e,"borderTopColor")}var o=new ce(this._pt,e.style,t,0,1,Zn),c=0,u=0,p,f,m,g,_,h,v,w,y,k,S,b;if(o.b=s,o.e=i,s+="",i+="",i.substring(0,6)==="var(--")i=we(e,i.substring(4,i.indexOf(")")));if(i==="auto")h=e.style[t],e.style[t]=i,i=we(e,t)||i,h?e.style[t]=h:Ve(e,t);if(p=[s,i],Gn(p),s=p[0],i=p[1],m=s.match(tt)||[],b=i.match(tt)||[],b.length){while(f=tt.exec(i)){if(v=f[0],y=i.substring(c,f.index),_)_=(_+1)%5;else if(y.substr(-5)==="rgba("||y.substr(-5)==="hsla(")_=1;if(v!==(h=m[u++]||"")){if(g=parseFloat(h)||0,S=h.substr((g+"").length),v.charAt(1)==="="&&(v=nt(g,v)+S),w=parseFloat(v),k=v.substr((w+"").length),c=tt.lastIndex-k.length,!k){if(k=k||me.units[t]||S,c===i.length)i+=k,o.e+=k}if(S!==k)g=We(e,t,h,k)||0;o._pt={_next:o._pt,p:y||u===1?y:",",s:g,c:w-g,m:_&&_<4||t==="zIndex"?Math.round:0}}}o.c=c<i.length?i.substring(c,i.length):""}else o.r=t==="display"&&i==="none"?Di:Oi;return Bn.test(i)&&(o.e=0),this._pt=o,o},Pi={top:"0%",bottom:"100%",left:"0%",right:"100%",center:"50%"},uo=function(e){var t=e.split(" "),s=t[0],i=t[1]||"50%";if(s==="top"||s==="bottom"||i==="left"||i==="right")e=s,s=i,i=e;return t[0]=Pi[s]||s,t[1]=Pi[i]||i,t.join(" ")},po=function(e,t){if(t.tween&&t.tween._time===t.tween._dur){var s=t.t,i=s.style,a=t.u,r=s._gsap,o,c,u;if(a==="all"||a===!0)i.cssText="",c=1;else{a=a.split(","),u=a.length;while(--u>-1){if(o=a[u],Ne[o])c=1,o=o==="transformOrigin"?_e:V;Ve(s,o)}}if(c){if(Ve(s,V),r)r.svg&&s.removeAttribute("transform"),i.scale=i.rotate=i.translate="none",Ut(s,1),r.uncache=1,Li(i)}}},cn={clearProps:function(e,t,s,i,a){if(a.data!=="isFromStart"){var r=e._pt=new ce(e._pt,t,s,0,0,po);return r.u=i,r.pr=-10,r.tween=a,e._props.push(s),1}}},Ht=[1,0,0,1,0,0],Bi={},qi=function(e){return e==="matrix(1, 0, 0, 1, 0, 0)"||e==="none"||!e},Ci=function(e){var t=we(e,V);return qi(t)?Ht:t.substr(7).match(zn).map(Y)},cs=function(e,t){var s=e._gsap||Be(e),i=e.style,a=Ci(e),r,o,c,u;if(s.svg&&e.getAttribute("transform"))return c=e.transform.baseVal.consolidate().matrix,a=[c.a,c.b,c.c,c.d,c.e,c.f],a.join(",")==="1,0,0,1,0,0"?Ht:a;else if(a===Ht&&!e.offsetParent&&e!==vt&&!s.svg){if(c=i.display,i.display="block",r=e.parentNode,!r||!e.offsetParent&&!e.getBoundingClientRect().width)u=1,o=e.nextElementSibling,vt.appendChild(e);if(a=Ci(e),c?i.display=c:Ve(e,"display"),u)o?r.insertBefore(e,o):r?r.appendChild(e):vt.removeChild(e)}return t&&a.length>6?[a[0],a[1],a[4],a[5],a[12],a[13]]:a},rs=function(e,t,s,i,a,r){var o=e._gsap,c=a||cs(e,!0),u=o.xOrigin||0,p=o.yOrigin||0,f=o.xOffset||0,m=o.yOffset||0,g=c[0],_=c[1],h=c[2],v=c[3],w=c[4],y=c[5],k=t.split(" "),S=parseFloat(k[0])||0,b=parseFloat(k[1])||0,P,x,R,T;if(!s)P=Fi(e),S=P.x+(~k[0].indexOf("%")?S/100*P.width:S),b=P.y+(~(k[1]||k[0]).indexOf("%")?b/100*P.height:b);else if(c!==Ht&&(x=g*v-_*h))R=S*(v/x)+b*(-h/x)+(h*y-v*w)/x,T=S*(-_/x)+b*(g/x)-(g*y-_*w)/x,S=R,b=T;if(i||i!==!1&&o.smooth)w=S-u,y=b-p,o.xOffset=f+(w*g+y*h)-w,o.yOffset=m+(w*_+y*v)-y;else o.xOffset=o.yOffset=0;if(o.xOrigin=S,o.yOrigin=b,o.smooth=!!i,o.origin=t,o.originIsAbsolute=!!s,e.style[_e]="0px 0px",r)je(r,o,"xOrigin",u,S),je(r,o,"yOrigin",p,b),je(r,o,"xOffset",f,o.xOffset),je(r,o,"yOffset",m,o.yOffset);e.setAttribute("data-svg-origin",S+" "+b)},Ut=function(e,t){var s=e._gsap||new Kn(e);if("x"in s&&!t&&!s.uncache)return s;var i=e.style,a=s.scaleX<0,r="px",o="deg",c=getComputedStyle(e),u=we(e,_e)||"0",p,f,m,g,_,h,v,w,y,k,S,b,P,x,R,T,M,X,W,q,G,se,te,Q,$e,ct,Rt,At,Xe,Ns,Me,Qe;if(p=f=m=h=v=w=y=k=S=0,g=_=1,s.svg=!!(e.getCTM&&zi(e)),c.translate){if(c.translate!=="none"||c.scale!=="none"||c.rotate!=="none")i[V]=(c.translate!=="none"?"translate3d("+(c.translate+" 0 0").split(" ").slice(0,3).join(", ")+") ":"")+(c.rotate!=="none"?"rotate("+c.rotate+") ":"")+(c.scale!=="none"?"scale("+c.scale.split(" ").join(",")+") ":"")+(c[V]!=="none"?c[V]:"");i.scale=i.rotate=i.translate="none"}if(x=cs(e,s.svg),s.svg){if(s.uncache)$e=e.getBBox(),u=s.xOrigin-$e.x+"px "+(s.yOrigin-$e.y)+"px",Q="";else Q=!t&&e.getAttribute("data-svg-origin");rs(e,Q||u,!!Q||s.originIsAbsolute,s.smooth!==!1,x)}if(b=s.xOrigin||0,P=s.yOrigin||0,x!==Ht){if(X=x[0],W=x[1],q=x[2],G=x[3],p=se=x[4],f=te=x[5],x.length===6){if(g=Math.sqrt(X*X+W*W),_=Math.sqrt(G*G+q*q),h=X||W?_t(W,X)*rt:0,y=q||G?_t(q,G)*rt+h:0,y&&(_*=Math.abs(Math.cos(y*bt))),s.svg)p-=b-(b*X+P*q),f-=P-(b*W+P*G)}else{if(Qe=x[6],Ns=x[7],Rt=x[8],At=x[9],Xe=x[10],Me=x[11],p=x[12],f=x[13],m=x[14],R=_t(Qe,Xe),v=R*rt,R)T=Math.cos(-R),M=Math.sin(-R),Q=se*T+Rt*M,$e=te*T+At*M,ct=Qe*T+Xe*M,Rt=se*-M+Rt*T,At=te*-M+At*T,Xe=Qe*-M+Xe*T,Me=Ns*-M+Me*T,se=Q,te=$e,Qe=ct;if(R=_t(-q,Xe),w=R*rt,R)T=Math.cos(-R),M=Math.sin(-R),Q=X*T-Rt*M,$e=W*T-At*M,ct=q*T-Xe*M,Me=G*M+Me*T,X=Q,W=$e,q=ct;if(R=_t(W,X),h=R*rt,R)T=Math.cos(R),M=Math.sin(R),Q=X*T+W*M,$e=se*T+te*M,W=W*T-X*M,te=te*T-se*M,X=Q,se=$e;if(v&&Math.abs(v)+Math.abs(h)>359.9)v=h=0,w=180-w;g=Y(Math.sqrt(X*X+W*W+q*q)),_=Y(Math.sqrt(te*te+Qe*Qe)),R=_t(se,te),y=Math.abs(R)>0.0002?R*rt:0,S=Me?1/(Me<0?-Me:Me):0}if(s.svg)Q=e.getAttribute("transform"),s.forceCSS=e.setAttribute("transform","")||!qi(we(e,V)),Q&&e.setAttribute("transform",Q)}if(Math.abs(y)>90&&Math.abs(y)<270)if(a)g*=-1,y+=h<=0?180:-180,h+=h<=0?180:-180;else _*=-1,y+=y<=0?180:-180;if(t=t||s.uncache,s.x=p-((s.xPercent=p&&(!t&&s.xPercent||(Math.round(e.offsetWidth/2)===Math.round(-p)?-50:0)))?e.offsetWidth*s.xPercent/100:0)+r,s.y=f-((s.yPercent=f&&(!t&&s.yPercent||(Math.round(e.offsetHeight/2)===Math.round(-f)?-50:0)))?e.offsetHeight*s.yPercent/100:0)+r,s.z=m+r,s.scaleX=Y(g),s.scaleY=Y(_),s.rotation=Y(h)+o,s.rotationX=Y(v)+o,s.rotationY=Y(w)+o,s.skewX=y+o,s.skewY=k+o,s.transformPerspective=S+r,s.zOrigin=parseFloat(u.split(" ")[2])||!t&&s.zOrigin||0)i[_e]=un(u);return s.xOffset=s.yOffset=0,s.force3D=me.force3D,s.renderTransform=s.svg?fo:Ni?Hi:ho,s.uncache=0,s},un=function(e){return(e=e.split(" "))[0]+" "+e[1]},ns=function(e,t,s){var i=ae(t);return Y(parseFloat(t)+parseFloat(We(e,"x",s+"px",i)))+i},ho=function(e,t){t.z="0px",t.rotationY=t.rotationX="0deg",t.force3D=0,Hi(e,t)},it="0deg",qt="0px",at=") ",Hi=function(e,t){var s=t||this,{xPercent:i,yPercent:a,x:r,y:o,z:c,rotation:u,rotationY:p,rotationX:f,skewX:m,skewY:g,scaleX:_,scaleY:h,transformPerspective:v,force3D:w,target:y,zOrigin:k}=s,S="",b=w==="auto"&&e&&e!==1||w===!0;if(k&&(f!==it||p!==it)){var P=parseFloat(p)*bt,x=Math.sin(P),R=Math.cos(P),T;P=parseFloat(f)*bt,T=Math.cos(P),r=ns(y,r,x*T*-k),o=ns(y,o,-Math.sin(P)*-k),c=ns(y,c,R*T*-k+k)}if(v!==qt)S+="perspective("+v+at;if(i||a)S+="translate("+i+"%, "+a+"%) ";if(b||r!==qt||o!==qt||c!==qt)S+=c!==qt||b?"translate3d("+r+", "+o+", "+c+") ":"translate("+r+", "+o+at;if(u!==it)S+="rotate("+u+at;if(p!==it)S+="rotateY("+p+at;if(f!==it)S+="rotateX("+f+at;if(m!==it||g!==it)S+="skew("+m+", "+g+at;if(_!==1||h!==1)S+="scale("+_+", "+h+at;y.style[V]=S||"translate(0, 0)"},fo=function(e,t){var s=t||this,{xPercent:i,yPercent:a,x:r,y:o,rotation:c,skewX:u,skewY:p,scaleX:f,scaleY:m,target:g,xOrigin:_,yOrigin:h,xOffset:v,yOffset:w,forceCSS:y}=s,k=parseFloat(r),S=parseFloat(o),b,P,x,R,T;if(c=parseFloat(c),u=parseFloat(u),p=parseFloat(p),p)p=parseFloat(p),u+=p,c+=p;if(c||u){if(c*=bt,u*=bt,b=Math.cos(c)*f,P=Math.sin(c)*f,x=Math.sin(c-u)*-m,R=Math.cos(c-u)*m,u){if(p*=bt,T=Math.tan(u-p),T=Math.sqrt(1+T*T),x*=T,R*=T,p)T=Math.tan(p),T=Math.sqrt(1+T*T),b*=T,P*=T}b=Y(b),P=Y(P),x=Y(x),R=Y(R)}else b=f,R=m,P=x=0;if(k&&!~(r+"").indexOf("px")||S&&!~(o+"").indexOf("px"))k=We(g,"x",r,"px"),S=We(g,"y",o,"px");if(_||h||v||w)k=Y(k+_-(_*b+h*x)+v),S=Y(S+h-(_*P+h*R)+w);if(i||a)T=g.getBBox(),k=Y(k+i/100*T.width),S=Y(S+a/100*T.height);T="matrix("+b+","+P+","+x+","+R+","+k+","+S+")",g.setAttribute("transform",T),y&&(g.style[V]=T)},mo=function(e,t,s,i,a){var r=360,o=ne(a),c=parseFloat(a)*(o&&~a.indexOf("rad")?rt:1),u=c-i,p=i+u+"deg",f,m;if(o){if(f=a.split("_")[1],f==="short"){if(u%=r,u!==u%(r/2))u+=u<0?r:-r}if(f==="cw"&&u<0)u=(u+r*xi)%r-~~(u/r)*r;else if(f==="ccw"&&u>0)u=(u-r*xi)%r-~~(u/r)*r}return e._pt=m=new ce(e._pt,t,s,i,u,Xr),m.e=p,m.u="deg",e._props.push(s),m},Mi=function(e,t){for(var s in t)e[s]=t[s];return e},go=function(e,t,s){var i=Mi({},s._gsap),a="perspective,force3D,transformOrigin,svgOrigin",r=s.style,o,c,u,p,f,m,g,_;if(i.svg)u=s.getAttribute("transform"),s.setAttribute("transform",""),r[V]=t,o=Ut(s,1),Ve(s,V),s.setAttribute("transform",u);else u=getComputedStyle(s)[V],r[V]=t,o=Ut(s,1),r[V]=u;for(c in Ne)if(u=i[c],p=o[c],u!==p&&a.indexOf(c)<0)g=ae(u),_=ae(p),f=g!==_?We(s,c,u,_):parseFloat(u),m=parseFloat(p),e._pt=new ce(e._pt,o,c,f,m-f,ss),e._pt.u=_||0,e._props.push(c);Mi(o,i)};de("padding,margin,Width,Radius",function(n,e){var t="Top",s="Right",i="Bottom",a="Left",r=(e<3?[t,s,i,a]:[t+a,t+s,i+s,i+a]).map(function(o){return e<2?n+o:"border"+o+n});cn[e>1?"border"+n:n]=function(o,c,u,p,f){var m,g;if(arguments.length<4)return m=r.map(function(_){return Ie(o,_,u)}),g=m.join(" "),g.split(m[0]).length===5?m[0]:g;m=(p+"").split(" "),g={},r.forEach(function(_,h){return g[_]=m[h]=m[h]||m[(h-1)/2|0]}),o.init(c,g,f)}});var us={name:"css",register:as,targetTest:function(e){return e.style&&e.nodeType},init:function(e,t,s,i,a){var r=this._props,o=e.style,c=s.vars.startAt,u,p,f,m,g,_,h,v,w,y,k,S,b,P,x,R,T;os||as(),this.styles=this.styles||Ii(e),R=this.styles.props,this.tween=s;for(h in t){if(h==="autoRound")continue;if(p=t[h],pe[h]&&Xn(h,t,s,i,e,a))continue;if(g=typeof p,_=cn[h],g==="function")p=p.call(s,i,e,a),g=typeof p;if(g==="string"&&~p.indexOf("random("))p=gt(p);if(_)_(this,e,h,p,s)&&(x=1);else if(h.substr(0,2)==="--"){if(u=(getComputedStyle(e).getPropertyValue(h)+"").trim(),p+="",De.lastIndex=0,!De.test(u))v=ae(u),w=ae(p),w?v!==w&&(u=We(e,h,u,w)+w):v&&(p+=v);this.add(o,"setProperty",u,p,i,a,0,0,h),r.push(h),R.push(h,0,o[h])}else if(g!=="undefined"){if(c&&h in c)u=typeof c[h]==="function"?c[h].call(s,i,e,a):c[h],ne(u)&&~u.indexOf("random(")&&(u=gt(u)),ae(u+"")||u==="auto"||(u+=me.units[h]||ae(Ie(e,h))||""),(u+"").charAt(1)==="="&&(u=Ie(e,h));else u=Ie(e,h);if(m=parseFloat(u),y=g==="string"&&p.charAt(1)==="="&&p.substr(0,2),y&&(p=p.substr(2)),f=parseFloat(p),h in Pe){if(h==="autoAlpha"){if(m===1&&Ie(e,"visibility")==="hidden"&&f)m=0;R.push("visibility",0,o.visibility),je(this,o,"visibility",m?"inherit":"hidden",f?"inherit":"hidden",!f)}if(h!=="scale"&&h!=="transform")h=Pe[h],~h.indexOf(",")&&(h=h.split(",")[0])}if(k=h in Ne,k){if(this.styles.save(h),T=p,g==="string"&&p.substring(0,6)==="var(--"){if(p=we(e,p.substring(4,p.indexOf(")"))),p.substring(0,5)==="calc("){var M=e.style.perspective;e.style.perspective=p,p=we(e,"perspective"),M?e.style.perspective=M:Ve(e,"perspective")}f=parseFloat(p)}if(!S)b=e._gsap,b.renderTransform&&!t.parseTransform||Ut(e,t.parseTransform),P=t.smoothOrigin!==!1&&b.smooth,S=this._pt=new ce(this._pt,o,V,0,1,b.renderTransform,b,0,-1),S.dep=1;if(h==="scale")this._pt=new ce(this._pt,b,"scaleY",b.scaleY,(y?nt(b.scaleY,y+f):f)-b.scaleY||0,ss),this._pt.u=0,r.push("scaleY",h),h+="X";else if(h==="transformOrigin"){if(R.push(_e,0,o[_e]),p=uo(p),b.svg)rs(e,p,0,P,0,this);else w=parseFloat(p.split(" ")[2])||0,w!==b.zOrigin&&je(this,b,"zOrigin",b.zOrigin,w),je(this,o,h,un(u),un(p));continue}else if(h==="svgOrigin"){rs(e,p,1,P,0,this);continue}else if(h in Bi){mo(this,b,h,m,y?nt(m,y+p):p);continue}else if(h==="smoothOrigin"){je(this,b,"smooth",b.smooth,p);continue}else if(h==="force3D"){b[h]=p;continue}else if(h==="transform"){go(this,p,e);continue}}else if(!(h in o))h=yt(h)||h;if(k||(f||f===0)&&(m||m===0)&&!Yr.test(p)&&h in o){if(v=(u+"").substr((m+"").length),f||(f=0),w=ae(p)||(h in me.units?me.units[h]:v),v!==w&&(m=We(e,h,u,w)),this._pt=new ce(this._pt,k?b:o,h,m,(y?nt(m,y+f):f)-m,!k&&(w==="px"||h==="zIndex")&&t.autoRound!==!1?Zr:ss),this._pt.u=w||0,k&&T!==p)this._pt.b=u,this._pt.e=T,this._pt.r=Jr;else if(v!==w&&w!=="%")this._pt.b=u,this._pt.r=Qr}else if(!(h in o)){if(h in e)this.add(e,h,u||e[h],y?y+p:p,i,a);else if(h!=="parseTransform"){rn(h,p);continue}}else co.call(this,e,h,u,y?y+p:p);k||(h in o?R.push(h,0,o[h]):typeof e[h]==="function"?R.push(h,2,e[h]()):R.push(h,1,u||e[h])),r.push(h)}}x&&ts(this)},render:function(e,t){if(t.tween._time||!ls()){var s=t._pt;while(s)s.r(e,s.d),s=s._next}else t.styles.revert()},get:Ie,aliases:Pe,getSetter:function(e,t,s){var i=Pe[t];return i&&i.indexOf(",")<0&&(t=i),t in Ne&&t!==_e&&(e._gsap.x||Ie(e,"x"))?s&&Si===s?t==="scale"?so:no:(Si=s||{})&&(t==="scale"?io:ao):e.style&&!an(e.style[t])?eo:~t.indexOf("-")?to:dn(e,t)},core:{_removeProperty:Ve,_getMatrix:cs}};le.utils.checkPrefix=yt;le.core.getStyleSaver=Ii;(function(n,e,t,s){var i=de(n+","+e+","+t,function(a){Ne[a]=1});de(e,function(a){me.units[a]="deg",Bi[a]=1}),Pe[i[13]]=n+","+e,de(s,function(a){var r=a.split(":");Pe[r[1]]=i[r[0]]})})("x,y,z,scale,scaleX,scaleY,xPercent,yPercent","rotation,rotationX,rotationY,skewX,skewY","transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective","0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY");de("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective",function(n){me.units[n]="px"});le.registerPlugin(us);var wt=le.registerPlugin(us)||le,Ul=wt.core.Tween;var Te=sessionStorage.getItem("karkhana_csrf")??"",hs,Vi=(n)=>{hs=n};class jt extends Error{status;code;next;constructor(n,e,t="REQUEST_FAILED",s){super(e);this.status=n;this.code=t;this.next=s}}function pn(n,e){let t=e.error?.detail??e.detail??`Request failed (${n})`,s=e.error?.code??(n===401?"AUTH_REQUIRED":"REQUEST_FAILED");return new jt(n,t,s,e.error?.next??null)}async function I(n,e={}){let t=new Headers(e.headers);if(!(e.body instanceof FormData))t.set("Content-Type","application/json");if((e.method&&e.method!=="GET"||n==="/api/auth/status")&&Te)t.set("X-CSRF-Token",Te);let s=await fetch(n,{...e,headers:t,credentials:"same-origin"});if(!s.ok){let i={};try{i=await s.json()}catch{}let a=pn(s.status,i);if(s.status===401&&!n.startsWith("/api/auth/"))hs?.();throw a}if(s.status===204)return;return s.json()}function Ui(n){if(n.csrf_token)Te=n.csrf_token,sessionStorage.setItem("karkhana_csrf",Te);return n}var hn=()=>{Te="",sessionStorage.removeItem("karkhana_csrf")};function ji(n){try{let e=JSON.parse(n);if(!e||typeof e!=="object"||!("type"in e))return;return e}catch{return}}async function*ps(n,e){let t=await fetch(n,{method:"POST",headers:{"Content-Type":"application/json",...Te?{"X-CSRF-Token":Te}:{}},body:JSON.stringify(e),credentials:"same-origin"});if(!t.ok||!t.body){let o={};try{o=await t.json()}catch{}let c=pn(t.status,o);if(t.status===401)hs?.();throw c}let s=t.body.getReader(),i=new TextDecoder,a="",r=0;for(;;){let{done:o,value:c}=await s.read();a+=i.decode(c,{stream:!o});let u=a.split(`
`);a=u.pop()??"";for(let p of u){if(!p.trim())continue;let f=ji(p);if(f)yield f;else r+=1}if(o)break}if(a.trim()){let o=ji(a);if(o)yield o;else r+=1}if(r)yield{type:"error",code:"STREAM_INCOMPLETE",error:`${r} line(s) of the local event stream could not be read.`,next:"The run may have been cut short. Check the audit trail."}}var O={authStatus:()=>I("/api/auth/status").then((n)=>{if(n.csrf_token)Te=n.csrf_token,sessionStorage.setItem("karkhana_csrf",Te);return n}),setup:(n)=>I("/api/auth/setup",{method:"POST",body:JSON.stringify(n)}).then(Ui),login:(n)=>I("/api/auth/login",{method:"POST",body:JSON.stringify(n)}).then(Ui),logout:()=>I("/api/auth/logout",{method:"POST"}).finally(()=>hn()),sealSetup:()=>I("/api/setup/seal",{method:"POST"}),me:()=>I("/api/me"),registry:()=>I("/api/registry"),roles:(n="assigned")=>I(`/api/roles?scope=${n}`),roleDiagnostics:()=>I("/api/roles/diagnostics"),foundryCatalogue:()=>I("/api/roles/catalogue"),draftRole:(n)=>I("/api/roles/draft",{method:"POST",body:JSON.stringify(n)}),installRole:(n)=>I("/api/roles/install",{method:"POST",body:JSON.stringify(n)}),approveRole:(n)=>I("/api/roles/approve",{method:"POST",body:JSON.stringify({role_id:n})}),system:()=>I("/api/system"),artifacts:()=>I("/api/artifacts"),activity:(n={})=>{let e=new URLSearchParams;if(n.tool)e.set("tool",n.tool);if(n.actor)e.set("actor",n.actor);return e.set("limit",String(n.limit??30)),I(`/api/activity?${e}`)},audit:()=>I("/api/audit?n=120"),verifyAudit:()=>I("/api/audit/verify"),checkpoint:()=>I("/api/audit/checkpoint"),recordProvision:(n,e)=>I("/api/audit/provision",{method:"POST",body:JSON.stringify({action:n,models:e})}),pendingRuns:()=>I("/api/runs/pending"),drill:()=>I("/api/sovereignty/drill",{method:"POST"}),conversations:()=>I("/api/conversations"),newConversation:(n)=>I("/api/conversations",{method:"POST",body:JSON.stringify(n)}),conversation:(n)=>I(`/api/conversations/${n}`),saveRun:(n,e)=>I(`/api/conversations/${n}/run`,{method:"POST",body:JSON.stringify(e)}),renameConversation:(n,e)=>I(`/api/conversations/${n}`,{method:"PATCH",body:JSON.stringify({title:e})}),saveTurn:(n,e)=>I(`/api/conversations/${n}/messages`,{method:"POST",body:JSON.stringify(e)}),deleteConversation:(n)=>I(`/api/conversations/${n}`,{method:"DELETE"}),outputFolders:()=>I("/api/output-folders"),createOutputFolder:(n)=>I("/api/output-folders",{method:"POST",body:JSON.stringify({name:n})}),async upload(n){let e=new FormData;e.append("file",n);let t=await fetch("/api/upload",{method:"POST",body:e,headers:Te?{"X-CSRF-Token":Te}:{},credentials:"same-origin"});if(!t.ok){let s={};try{s=await t.json()}catch{}throw pn(t.status,s)}return t.json()},run:(n)=>ps("/api/chat",n),decidePlan:(n)=>ps("/api/chat/plan",n),async*scanHardware(){for await(let n of ps("/api/hardware/scan",{}))yield n},async downloadArtifact(n){let e=await fetch(n.download_url,{credentials:"same-origin"});if(!e.ok){let a={};try{a=await e.json()}catch{}throw pn(e.status,a)}let t=await e.blob(),s=URL.createObjectURL(t),i=document.createElement("a");i.href=s,i.download=n.name,i.click(),URL.revokeObjectURL(s)}};var d=(n)=>String(n??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"),fn=(n)=>{if(n<1024)return`${n} B`;if(n<1048576)return`${(n/1024).toFixed(1)} KB`;return`${(n/1048576).toFixed(1)} MB`},Ge=(n)=>{let e=Math.max(0,Math.round((Date.now()-new Date(n).getTime())/1000));if(e<60)return`${e}s ago`;if(e<3600)return`${Math.round(e/60)}m ago`;return new Date(n).toLocaleString()},Wi=(n)=>n.title.split(/\s+/).filter(Boolean).map((e)=>e[0]).join("").slice(0,2).toUpperCase(),$t=(n)=>n?`${n.slice(0,8)}…${n.slice(-6)}`:"not available",Gi=(n,e)=>n?.find((t)=>t.id===e),_o={recommended:"Recommended",fits_with_swap:"Fits · expect swap",will_not_fit:"Outside budget",wrong_device:"Wrong device",not_approved:"Not approved"},fs=(n)=>_o[n],vo={recommended:"fits",fits_with_swap:"swap",will_not_fit:"outside",wrong_device:"outside",not_approved:"missing"},Ki=(n)=>vo[n],bo={pass:"Verified",partial:"Partial",warning:"Review",fail:"Failed",unverified:"Unverified here"},kt=(n)=>bo[n]??n.toUpperCase(),lt=(n)=>n.replace(/[_-]+/g," ").replace(/\b\w/g,(e)=>e.toUpperCase()),Yi=(n)=>n.split(/\s+/).filter(Boolean).map((e)=>e[0]).join("").slice(0,2).toUpperCase(),yo={role_default:"role bundle default",operator:"set by you",clamped_to_role_ceiling:"reduced to the role ceiling",clamped_to_minimum:"raised to the minimum of 1"},ms=(n)=>n&&yo[n]||"role bundle default",gs=(n,e)=>{let t=n.trim();if(!t)return;let s=Number.parseInt(t,10);if(!Number.isFinite(s))return;if(s<1)return 1;return Math.min(s,e)};var wo=()=>({role_id:"",title:"",subtitle:"",persona:"",owner:"",description:"",tools_allowed:[],tools_denied:[],reads:[],denied:[],prefer:["general"],honesty:["never_guess"],panels:["my_tasks","recent_artifacts"],artifacts:[],citations:"required",refusal_policy:"strict"}),Xi=(n,e)=>{let t=Number.parseInt(n??"",10);return Number.isFinite(t)&&t>0?t:e};function $o(){return{open:!1,catalogue:void 0,error:void 0,busy:!1,step:"identity",form:wo(),compiled:void 0,installed:void 0,error_field:void 0}}var _s=()=>({running:!1,lines:[],hardware:void 0,lanes:{},rows:[],weights:{},install:[],limitations:[],error:void 0}),l={auth:"loading",setupRequired:!1,tab:"work",wizard:!1,wizardStep:0,personaId:void 0,model:"auto",attachments:[],running:!1,events:[],roles:[],roleDiagnostics:[],rolesDir:"roles",artifacts:[],activity:[],audit:[],runId:void 0,showTrace:!0,showTools:!0,showAgents:!0,provision:void 0,mobilePanel:null,planNote:"",railContext:sessionStorage.getItem("karkhana_rail_l")!=="0",railInspector:sessionStorage.getItem("karkhana_rail_r")!=="0",railWidthLeft:Xi(localStorage.getItem("karkhana_w_l"),236),railWidthRight:Xi(localStorage.getItem("karkhana_w_r"),292),user:void 0,router:void 0,answer:void 0,grounded:void 0,registry:void 0,machine:void 0,auditState:void 0,checkpoint:void 0,drill:void 0,pendingPlan:void 0,notice:void 0,loadError:void 0,scan:_s(),foundry:$o(),conversationId:void 0,replayId:void 0,sessionRun:void 0,sessionOpen:!1,conversations:[],replay:void 0,stepBudget:void 0,stepBudgetApplied:void 0,stepBudgetSource:void 0,outputFolder:"",outputFolders:[],newFolderName:"",folderBusy:!1,historyQuery:""},Z={work:{label:"Work",eyebrow:"Active workstation",title:"Workbench",blurb:"Run a governed task against the approved local corpus."},history:{label:"History",eyebrow:"Past sessions",title:"History",blurb:"Every session on this host, with the run it produced."},files:{label:"Files",eyebrow:"Deliverables and inputs",title:"Files",blurb:"Every file a run produced, plus the evidence you staged for it."},tasks:{label:"Tasks",eyebrow:"Role panels",title:"Tasks and evidence",blurb:"What this role has done recently, read back out of the audit trail."},roles:{label:"Roles",eyebrow:"Role foundry",title:"Persona policies",blurb:"Each role is a versioned server policy, loaded from disk at request time."},models:{label:"Models",eyebrow:"Local model pool",title:"Model lifecycle",blurb:"What this host can actually run, and why the router chose it."},onboard:{label:"Onboard",eyebrow:"Setup and validation",title:"Onboarding",blurb:"Machine fit, workstation policy, model pool and the honesty contract."},govern:{label:"Govern",eyebrow:"Sovereignty controls",title:"Governance",blurb:"Placement, egress enforcement, sandbox isolation and what is still unproven."},audit:{label:"Audit",eyebrow:"Tamper-evident activity",title:"Evidence ledger",blurb:"SHA-256 chained records, verified locally against a separate anchor."}},ve=()=>l.roles.find((n)=>n.id===l.personaId),dt=()=>l.roles.filter((n)=>n.selectable!==!1),Vt=()=>{l.events=[],l.router=void 0,l.answer=void 0,l.grounded=void 0,l.runId=void 0,l.pendingPlan=void 0,l.planNote=""},vs=(n)=>{l.notice=n};var bs={work:'<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>',files:'<path d="M4 6h5l2 2h9v11H4zM8 13h8"/>',tasks:'<path d="M4 6h4v4H4zM4 15h4v4H4zM11 8h9M11 17h9"/>',roles:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20c.8-4 2.5-6 5.5-6s4.7 2 5.5 6M16 5.5a3 3 0 0 1 0 5.7M17 14c2 .7 3.2 2.7 3.5 6"/>',models:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5M8 17h7"/>',onboard:'<path d="M12 3l8 4v6c0 5-3.4 7.7-8 8-4.6-.3-8-3-8-8V7z"/><path d="M9 12l2.2 2.2L15.5 10"/>',govern:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v4M12 15h.01"/>',audit:'<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',plus:'<path d="M12 5v14M5 12h14"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16zM14.5 5.5l4 4"/>',arrow:'<path d="M5 12h14M14 7l5 5-5 5"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',download:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',check:'<path d="M4 12.5l5 5L20 6.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',chevron:'<path d="M9 6l6 6-6 6"/>',"chevron-left":'<path d="M15 5l-7 7 7 7"/>',"chevron-right":'<path d="M9 5l7 7-7 7"/>',panel:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16M15 4v16"/>',refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>',play:'<path d="M7 4l12 8-12 8z"/>',stop:'<path d="M6 6h12v12H6z"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'},D=(n)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${bs[n]??bs.work}</svg>`,ue=(n,e="live")=>`<span class="status-chip ${e}"><i></i>${d(n)}</span>`,mn=(n,e,t)=>`<article class="machine-card"><span>${d(n)}</span><b>${d(e)}</b><i class="${t}">${d(kt(t))}</i></article>`,Ji=(n)=>`<div class="check-row"><i class="${d(n.status)}"></i><div><b>${d(n.label)}</b><p>${d(n.detail)}</p>${n.fix?`<small>${d(n.fix)}</small>`:""}</div><span>${d(kt(n.status).toUpperCase())}</span></div>`,ws=(n,e="")=>Array.from({length:n},()=>`<div class="skeleton ${e}"></div>`).join(""),Ke=(n,e,t)=>`<div class="empty-ledger"><b>${d(n)}</b><p>${d(e)}</p>${t??""}</div>`;function ko(){let n=l.conversations.slice(0,5),e=l.conversations.length;return`<div class="rail-strip history-rail">
    <button class="history-trigger" data-tab="history" aria-haspopup="true"
      title="Open the full session directory">
      <span>${D("files")} History</span>
      <b>${e}</b>
    </button>
    <div class="history-popover" role="group" aria-label="Recent sessions">
      ${n.length?`<ul class="history-rail-list">${n.map((t)=>{let s=l.replayId===t.id;return`<li>
          <button class="history-rail-item${s?" open":""}"
            data-open-conversation="${d(t.id)}" aria-current="${s}">
            <b>${d(t.title)}</b>
            <small>${d(Ge(new Date(t.updated_at*1000).toISOString()))}${t.task_class?` · ${d(t.task_class)}`:""}</small>
          </button>
        </li>`}).join("")}</ul>`:'<p class="empty-copy">No sessions yet.</p>'}
      <button class="history-rail-more" data-tab="history">${e?`Open all ${e} session${e===1?"":"s"}`:"Open History"}</button>
    </div>
  </div>`}function So(){if(!l.sessionOpen)return"";let n=l.sessionRun,e=l.replay?.title??"session";return`<div class="session-banner" role="status">
    <div>
      <b>${D("files")} Reopened session · ${d(e)}</b>
      <small>${n?`${n.event_count} recorded event${n.event_count===1?"":"s"} · ${n.model||"no model recorded"}${n.output_folder?` · outputs/${d(n.output_folder)}`:""}`:"This session stored no run record, so only its transcript is available."}</small>
    </div>
    <div class="session-banner-actions">
      <button class="ghost" data-action="close-replay">Close</button>
      <button class="secondary" data-action="new-conversation">${D("play")} New session</button>
    </div>
    ${n&&n.truncated_events?`<p class="session-truncated">${n.truncated_events} later event(s) were not
           stored in this snapshot. The full run is in the audit trail.</p>`:""}
  </div>`}function $s(){let n=l.historyQuery.trim().toLowerCase(),e=l.conversations,t=n?e.filter((a)=>a.title.toLowerCase().includes(n)||(a.persona||"").toLowerCase().includes(n)):e,s=l.user?.display_name??l.user?.username??"you",i=l.replay;if(!t.length)return n?Ke("No match",`Nothing in your history matches "${l.historyQuery}".`):Ke("No runs yet","Start a run on the Work tab and it is recorded here automatically. Everything stays on this host.");return`<ul class="history-table">${t.map((a)=>{let r=l.replayId===a.id&&i!==void 0;return`<li class="history-row${r?" open":""}">
      <button class="history-row-main" data-open-conversation="${d(a.id)}"
        aria-expanded="${r}">
        ${D("files")}
        <span class="history-row-text">
          <b>${d(a.title)}</b>
          <small>${d(a.persona||"no persona")} · ${a.message_count} message${a.message_count===1?"":"s"} · by ${d(s)}</small>
        </span>
      </button>
      <span class="history-row-when">${d(Ge(new Date(a.updated_at*1000).toISOString()))}</span>
      <button class="ghost" data-rename-conversation="${d(a.id)}"
        aria-label="Rename ${d(a.title)}" title="Rename session">${D("edit")}</button>
      <button class="ghost" data-delete-conversation="${d(a.id)}"
        aria-label="Delete ${d(a.title)}" title="Delete session">${D("x")}</button>
      ${r?`<div class="history-row-detail">
        <ol class="history-messages">${i.messages.map((o)=>`<li class="hm-${d(o.role)}">
          <span>${d(o.role)}</span><p>${d(o.content)}</p>
        </li>`).join("")||'<li><p class="empty-copy">This run recorded no transcript.</p></li>'}</ol>
        <div class="history-row-actions">
          <button class="ghost" data-action="close-replay">Close</button>
          <button class="secondary" data-action="new-conversation">${D("play")} New run from here</button>
        </div>
        <p class="inline-note">Read-only record. It is not replayed into the next
          run, so repeating a task stays reproducible. Starting a new run creates a
          separate record rather than appending to this one.</p>
      </div>`:""}
    </li>`}).join("")}</ul>`}function Zi(){let n=l.conversations;return`<div class="section-view history-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.history.eyebrow)}</p>
        <h1>History</h1>
        <p class="view-blurb">${d(Z.history.blurb)}</p></div>
      <div class="history-head-tools">
        <span class="section-count">${n.length} session${n.length===1?"":"s"} on this host</span>
        <button class="secondary" data-action="new-conversation">${D("play")} New session</button>
      </div>
    </header>
    <div class="history-search">
      <label class="sr-only" for="history-search">Search past runs</label>
      ${D("search")}
      <input id="history-search" type="search" maxlength="120"
        placeholder="Search past runs" value="${d(l.historyQuery)}"
        autocomplete="off">
    </div>
    <div class="history-body">${$s()}</div>
  </div>`}function ea(){let n=ve(),e=Z.work;return`<div class="work-view">
    <header class="work-head centered">
      <div>
        <p class="eyebrow">${l.runId?`Run ${d(l.runId.slice(0,8))}`:"New task"} · ${d(e.eyebrow)}</p>
        <h1>${d(n?.title??"Select a workstation")}</h1>
        <p>${d(n?.persona??"Choose a role in the context panel to begin.")}</p>
      </div>
    </header>
    ${So()}
    <div class="run-stage ${ys().length||l.pendingPlan?"has-events":"empty"}">
      ${l.pendingPlan?ks(l.pendingPlan):ys().length?Ss():xo(n)}
      ${l.running?'<div class="run-progress"><i></i><span>Local agent is working</span></div>':""}
    </div>
    ${To()}
  </div>`}function ys(){return l.sessionOpen&&l.sessionRun?l.sessionRun.events:l.events}function xo(n){if(!n)return`<div class="empty-work"><div class="empty-orbit"><span>K</span></div>
      <p class="eyebrow">No workstation selected</p><h2>Pick a role to begin</h2>
      <p>${l.roles.length?"Roles are assigned per account. Open the Roles tab to inspect the policies, or choose one in the context panel.":"This account has no role assigned. An administrator must assign at least one role bundle."}</p></div>`;if(n.selectable===!1)return`<div class="empty-work"><div class="empty-orbit"><span>!</span></div>
      <p class="eyebrow">Role not runnable</p><h2>${d(n.title)} cannot be started</h2>
      <p>Its policy status is <b>${d(n.status)}</b>, which is not selectable. An author must set <code>status: approved</code> in <code>roles/${d(n.id)}/role.yaml</code> after review.</p></div>`;let e=n.quick_tasks.length?n.quick_tasks:[{label:"Describe the job",prompt:""}];return`<div class="empty-work">
    <div class="empty-orbit"><span>K</span></div>
    <p class="eyebrow">Ready on this host</p>
    <h2>What should ${d(n.title.toLowerCase())} do?</h2>
    <p>${d(n.description||"Attach approved local evidence or pick a role-specific task. The run shows routing, policy gates, tool activity and grounding.")}</p>
    <div class="quick-grid">${e.map((t)=>`<button data-quick="${d(t.prompt)}"><span>${d(t.label)}</span>${D("arrow")}</button>`).join("")}</div>
    <div class="budget-strip">
      <span>Steps <b>${l.stepBudgetApplied??l.stepBudget??n.loop_budget.steps}</b></span>
      <span>Tool calls <b>${n.loop_budget.tool_calls}</b></span>
      <span>Wall clock <b>${n.loop_budget.wall_clock_s}s</b></span>
      <span>Plan gate <b>${d(n.plan_gate.require_plan_approval)}</b></span>
      <span>Autonomy <b>${d(n.autonomy)}</b></span>
    </div>
  </div>`}function To(){let n=ve(),e=l.sessionOpen,t=l.running||e||!n||n.selectable===!1,s=l.attachments.length?`${l.attachments.length} attached`:"Attach file";return`<form class="composer" id="composer">
    <div class="composer-context">
      <span>${d(n?.title??"No persona")}</span><i></i>
      <span>${l.model==="auto"?"Automatic model":d(l.model)}</span><i></i>
      <span>${l.attachments.length} attachment${l.attachments.length===1?"":"s"}</span>
      ${l.pendingPlan?"<i></i><span>Awaiting plan decision</span>":""}
    </div>
    ${l.attachments.length?`<div class="composer-staged">${l.attachments.map(_n).join("")}</div>`:""}
    <label class="sr-only" for="prompt">Task for the local agent</label>
    <textarea id="prompt" name="prompt" rows="3" maxlength="20000"
      placeholder="Describe the job. State the deliverable, the source constraints, and what must be verified."
      ${t?"disabled":""}></textarea>
    <div class="composer-actions">
      <div class="composer-tools">
        <label class="composer-attach" for="file-input" title="${d(na())}">
          ${D("upload")}<span>${d(s)}</span>
        </label>
        ${Ro()}
        ${Ao()}
      </div>
      <div class="composer-submit">
        <span>${e?"This session is open for reading. Start a new session to run a task.":t&&n?.selectable===!1?"This role is not selectable, so the run control is disabled.":"The model receives only role-allowed tools and scoped files."}</span>
        <button class="primary" type="submit" ${t?"disabled":""}>${l.running?"Running…":"Run locally"} <kbd>Ctrl ↵</kbd></button>
      </div>
    </div>
    <input id="file-input" class="sr-only" type="file" multiple
      accept="${d(Co())}">
  </form>`}function Ro(){let n=l.outputFolder,e=l.outputFolders.some((t)=>t.name===n);return`<div class="folder-picker">
    <label class="sr-only" for="folder-select">Save deliverables to</label>
    <select id="folder-select" title="The server writes into workspace/outputs">
      <option value=""${n===""?" selected":""}>workspace/outputs</option>
      ${e||!n?"":`<option value="${d(n)}" selected>${d(n)}/</option>`}
      ${l.outputFolders.map((t)=>`<option value="${d(t.name)}"${t.name===n?" selected":""}>${d(t.name)}/ (${t.file_count})</option>`).join("")}
    </select>
    <button class="ghost" type="button" data-action="new-folder"
      title="Create a new destination folder">+</button>
  </div>`}function Ao(){let e=ve()?.loop_budget.steps??0,t=l.stepBudget;return`<div class="step-picker">
    <label for="step-budget">Steps</label>
    <input id="step-budget" type="number" inputmode="numeric" min="1" max="${e}"
      value="${t??""}" placeholder="${e}" ${e?"":"disabled"}
      aria-describedby="step-budget-hint"
      title="Leave empty to use the role's own step budget (${e})">
    <span id="step-budget-hint" class="step-picker-hint">${t===void 0?`role recommends ${e}`:`manual · max ${e}`}</span>
  </div>`}var gn={ok:{label:"Plan fits this role's budget and tool grants",chip:"pass"},warn:{label:"Review before approving",chip:"warn"},blocked:{label:"Cannot run as written",chip:"bad"},unchecked:{label:"Not checked — no role budget applied",chip:"idle"}};function Eo(n){let e=n.preflight;if(!e)return"";let t=gn[e.verdict]??gn.unchecked,s=e.findings.map((a)=>`<li class="pf-${a.level}">
      <span class="pf-code">${d(a.code)}</span>
      <span>${d(a.detail)}</span>
    </li>`).join(""),i=`<div class="pf-facts">
      <span>Verdict <b>${d(e.verdict)}</b></span>
      <span>Steps <b>${e.steps} of ${e.budget?.steps??"?"}</b></span>
      <span>Tool steps <b>${e.tool_steps}</b></span>
      <span>Estimate <b>${e.est_s}s</b></span>
    </div>`;return`<section class="preflight" data-verdict="${d(e.verdict)}"
      aria-label="Pre-flight plan check">
    <header>
      <p class="eyebrow">Pre-flight check</p>
      <span class="status-chip ${t.chip}"><i></i>${d(t.label)}</span>
    </header>
    <p class="pf-summary">${d(e.summary)}</p>
    ${i}
    ${s?`<ul class="pf-findings">${s}</ul>`:""}
    ${e.edited?'<p class="pf-edited">Re-checked after your edit.</p>':""}
  </section>`}function ks(n){let e=n.preflight?.verdict==="blocked";return`<div class="plan-card" role="group" aria-labelledby="plan-heading">
    <header>
      <div>
        <p class="eyebrow">Plan approval required</p>
        <h2 id="plan-heading">Nothing has run yet.</h2>
      </div>
      <span class="status-chip warn"><i></i>Awaiting decision</span>
    </header>
    <p class="plan-gate-reason">${d(n.gate)}</p>
    ${Eo(n)}
    <ol class="plan-steps" id="plan-steps">
      ${n.steps.map((t,s)=>`<li data-step-row="${s}">
        ${n.allow_step_editing?`<input type="checkbox" class="plan-step-on" data-plan-on="${s}" checked
               aria-label="Run step ${s+1}">
             <input type="text" class="plan-step-input" data-plan-step="${s}" value="${d(t)}" maxlength="200" aria-label="Plan step ${s+1} text">`:`<span>${d(t)}</span>`}
      </li>`).join("")}
    </ol>
    ${n.allow_step_editing?`<p class="plan-step-hint">Unticking a step removes it from the run.
          The loop is a governed ReAct pass, so the model re-plans within the
          remaining steps — it does not execute what you removed.</p>`:""}
    <div class="plan-facts">
      <span>Task class <b>${d(n.task_class)}</b></span>
      <span>Model <b>${d(n.model)}</b></span>
      <span>Budget <b>${n.budget.steps} steps · ${n.budget.tool_calls} tools · ${n.budget.wall_clock_s}s</b></span>
      <span>Step editing <b>${n.allow_step_editing?"allowed by policy":"not allowed by policy"}</b></span>
    </div>
    <p class="budget-source">Step budget: ${d(ms(n.budget.step_budget_source))}. ${n.budget.role_ceiling_steps!==void 0&&n.budget.role_ceiling_steps!==n.budget.steps?`This role allows up to ${n.budget.role_ceiling_steps} steps.`:"This is the role bundle's own limit."}</p>
    <label class="plan-step-budget">Steps for this run
      <input id="plan-step-budget" type="number" inputmode="numeric" min="1"
        max="${n.budget.role_ceiling_steps??n.budget.steps}"
        value="${n.budget.steps}" placeholder="${n.budget.steps}">
      <small>Empty keeps the ${n.budget.steps} shown above. The server clamps this
        to the role ceiling of ${n.budget.role_ceiling_steps??n.budget.steps}.</small>
    </label>
    <label class="plan-note">Optional note for the audit trail
      <input type="text" id="plan-note" maxlength="500" value="${d(l.planNote)}" placeholder="e.g. wrong scope —¢¬ split by equipment tag">
    </label>
    <footer>
      <button class="secondary" data-action="plan-deny">${D("x")} Deny plan</button>
      <button class="primary" data-action="plan-approve"${e?' disabled aria-disabled="true"':""}>${D("play")} Approve and run</button>
    </footer>
    <p class="inline-note">${e?"This plan cannot run as written. Edit the steps, or deny it —¢¬ the server re-checks on approve and will refuse a plan that still does not fit.":"Approving starts the governed loop with the budget above. Denying executes nothing and is recorded."}</p>
  </div>`}function Ss(){let e=ys().filter((s)=>{if(["tool","observation","policy_gate","blocked"].includes(s.type))return l.showTools;if(s.type==="step")return l.showAgents;if(s.type==="router")return l.showTrace;return!0});if([l.showTrace,l.showTools,l.showAgents].every((s)=>s===!1))return Ke("All run detail is hidden","Every detail toggle in the context panel is off, so there is nothing to show. Turn one back on to inspect the run.");if(!e.length)return Ke("Nothing recorded yet","This run has not emitted any events. Steps, tool calls and the routing decision appear here as they happen.");return`<div class="timeline"><div class="timeline-rail"></div>${e.map(Po).join("")}</div>`}function Po(n){if(n.type==="router"){let e=n.stages??[];return`<article class="timeline-item router">
      <span class="timeline-dot">R</span>
      <div>
        <header><b>Routing decision</b><span>${d(n.task_class)}</span></header>
        <p><b>${d(n.model)}</b> — ${d(n.reason)}</p>
        <div class="route-meta">
          <span>Lane <b>${d(n.lane??"gpu")}</b></span>
          <span>Device matched <b>${d(n.device??"gpu")}</b></span>
          <span>Profile source <b>${d(n.profile_source??"unknown")}</b></span>
        </div>
        ${n.placement_note?`<em>${d(n.placement_note)}</em>`:""}
        ${n.override_warning?`<em>${d(n.override_warning)}</em>`:""}
        ${e.length?`<details><summary>Decision stages (${e.length})</summary><ol class="stage-list">${e.map((t)=>`<li><b>${d(t.stage)}</b> →¢ ™ ${d(String(t.result))}<small>${d(t.why)}</small></li>`).join("")}</ol></details>`:""}
        ${n.fallbacks?.length?`<details><summary>Fallback order (${n.fallbacks.length})</summary><pre>${d(n.fallbacks.join(`
`))}</pre></details>`:""}
      </div>
    </article>`}if(n.type==="preflight"){let e=n,t=gn[e.verdict]??gn.unchecked,s=(e.findings??[]).map((i)=>`<li class="pf-${i.level}">
        <span class="pf-code">${d(i.code)}</span>
        <span>${d(i.detail)}</span></li>`).join("");return`<article class="timeline-item preflight-item" data-verdict="${d(e.verdict)}">
      <span class="timeline-dot">${D("check")}</span>
      <div><header><b>Pre-flight re-check${e.edited?" · after edit":""}</b>
        <span>${d(e.verdict)}</span></header>
        <p>${d(e.summary)}</p>
        <small>${e.steps} steps · ${e.tool_steps} tool steps · ${e.est_s}s estimated ·
          budget ${e.budget?.steps??"?"} steps</small>
        ${s?`<ul class="pf-findings">${s}</ul>`:""}
        <small>${d(t.label)}</small></div></article>`}if(n.type==="plan_approved")return`<article class="timeline-item gate allowed">
      <span class="timeline-dot">${D("check")}</span>
      <div><header><b>Plan approved</b><span>${n.edited?"edited by operator":"as proposed"}</span></header>
      <p>${d(String(n.note??""))}</p></div></article>`;if(n.type==="step"){let e=n.budget;return`<article class="timeline-item step">
      <span class="timeline-dot">${d(String(n.step??""))}</span>
      <div><header><b>Planner Agent · Step</b><span>${d(String(n.model??""))}</span></header>
      <p>${d(String(n.summary??"Deciding the next governed action."))}</p>
      ${e?`<small>Step ${e.step??"?"} of ${e.max_steps??"?"} · ${e.remaining_s??"?"}s of wall clock left</small>`:""}</div></article>`}if(n.type==="policy_gate"){let e=n.allowed===!0;return`<article class="timeline-item gate ${e?"allowed":"denied"}">
      <span class="timeline-dot">${e?D("check"):D("x")}</span>
      <div><header><b>Policy gate · ${d(String(n.tool??"unknown"))}</b><span>${e?"ALLOWED":"BLOCKED"}</span></header>
      <p>${d(String(n.reason??""))}</p>
      <small>Policy ${d(String(n.policy_version??""))}</small></div></article>`}if(n.type==="tool"){let e=String(n.tool??""),t=e.includes("kb")?"Retriever Agent":e.includes("sandbox")||e.includes("test")?"Code Interpreter Agent":e.includes("ocr")||e.includes("vision")?"Vision Analyst Agent":e.includes("gen_")?"Document Generator Agent":"Planner Agent";return`<article class="timeline-item tool">
      <span class="timeline-dot">↗</span>
      <div><header><b>${d(t)} · ${d(e)}</b><span>governed</span></header>
      <details><summary>Arguments</summary><pre>${d(JSON.stringify(n.args??{},null,2))}</pre></details></div></article>`}if(n.type==="observation"){let e=String(n.tool??""),t=e.includes("kb")?"Retriever Agent":e.includes("sandbox")||e.includes("test")?"Code Interpreter Agent":e.includes("ocr")||e.includes("vision")?"Vision Analyst Agent":e.includes("gen_")?"Document Generator Agent":"Planner Agent";return`<article class="timeline-item observation">
      <span class="timeline-dot">←</span>
      <div><header><b>${d(t)} · result</b><span>local evidence</span></header>
      <details><summary>Inspect result</summary><pre>${d(String(n.result??""))}</pre></details></div></article>`}if(n.type==="grounding")return`<article class="timeline-item grounding refused">
      <span class="timeline-dot">⚖</span>
      <div><header><b>Critic Agent · Grounding</b><span>REFUSED</span></header>
      <p>${d(String(n.reason??""))}</p></div></article>`;if(n.type==="final")return`<article class="timeline-item final">
      <span class="timeline-dot">✓</span>
      <div><header><b>Final result</b><span>${n.grounded?"GROUNDED IN EVIDENCE":"NOT GROUNDED"}</span></header>
      <p>${d(String(n.answer??""))}</p>
      ${l.artifacts.length?`<div class="final-actions"><button class="secondary" data-action="open-files">${D("files")} Open produced files</button></div>`:""}</div></article>`;if(n.type==="error")return`<article class="timeline-item error">
      <span class="timeline-dot">!</span>
      <div><header><b>Run stopped · ${d(String(n.code??"ERROR"))}</b><span>action needed</span></header>
      <p>${d(String(n.error??""))}</p>
      ${n.next?`<small>${d(String(n.next))}</small>`:""}
      ${n.audit_record?`<small>Audit record ${d(String(n.audit_record).slice(0,12))}…¢¬¦</small>`:""}</div></article>`;return`<article class="timeline-item neutral">
    <span class="timeline-dot">·</span>
    <div><header><b>${d(lt(n.type))}</b><span>recorded</span></header></div></article>`}function ta(){let n=l.artifacts;return`<div class="section-view files-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.files.eyebrow)}</p><h1>${d(Z.files.title)}</h1></div>
      <span class="section-count">${n.length} produced · ${l.attachments.length} staged</span>
    </header>
    <div class="files-body">
      <section class="files-block">
        <header class="block-head">
          <div><h2>Produced deliverables</h2><p>Files written by runs into <code>workspace/outputs</code>. Each one carries a SHA-256 you can check after download.</p></div>
          <button class="secondary" data-action="refresh-artifacts">${D("refresh")} Refresh</button>
        </header>
        ${n.length?`<div class="artifact-table">
          <div class="artifact-head"><span>File</span><span>Type</span><span>Size</span><span>SHA-256</span><span></span></div>
          ${n.map(Mo).join("")}
        </div>`:Ke("No deliverables yet","Run a task that produces a document, spreadsheet or dataset. The file lands here with a hash and a download link.")}
      </section>
      <section class="files-block">
        <header class="block-head">
          <div><h2>Staged evidence for this run</h2><p>Uploads are stored under opaque ids. The server validates the id against the stored file before any run uses it.</p></div>
        </header>
        ${l.attachments.length?`<div class="attachment-list wide">${l.attachments.map(_n).join("")}</div>`:`<p class="inline-note">No files staged. ${d(na())} Use <b>Attach file</b> beside the prompt box.</p>`}
      </section>
    </div>
  </div>`}function Co(){let n=ve(),e=n?.upload_accept?.length?n.upload_accept:[];if(!e.length)return".pdf,.png,.jpg,.jpeg,.tif,.tiff,.bmp,.webp,.csv,.xlsx,.xls,.docx,.txt,.md,.py,.json";return e.map((t)=>t.startsWith(".")?t:`.${t}`).join(",")}function na(){return ve()?.upload_hint||"Attach the source document the task must be grounded in."}function Mo(n){return`<article class="artifact-row">
    <div><b>${d(n.name)}</b><small>${d(Ge(n.modified_at))}</small></div>
    <span class="kind">${d(n.kind.toUpperCase())}</span>
    <span>${d(fn(n.size_bytes))}</span>
    <code title="${d(n.sha256)}">${d($t(n.sha256))}</code>
    <button class="secondary" data-download="${d(n.artifact_id)}">${D("download")} Download</button>
  </article>`}function Oo(n){if(!n)return"";if(n.state==="counted"&&typeof n.tokens==="number"){let e=`${n.tokens.toLocaleString()} token${n.tokens===1?"":"s"}`;return`<span class="token-badge counted" title="${n.truncated?"Counted on the first 2,000,000 characters.":`Counted by ${d(n.model??"the local model")}.`}">${d(e)}</span>`}if(n.state==="pending")return`<span class="token-badge pending" title="${d(n.reason??"Counted once the vision lane reads the file.")}">counting at run</span>`;return`<span class="token-badge unavailable" title="${d(n.reason??"The local model could not be reached.")}">count unavailable</span>`}function _n(n){return`<div class="attachment"><span>${d(n.kind.toUpperCase())}</span>
    <div><b>${d(n.name)}</b><small>${d(fn(n.size))} · local${Oo(n.tokens)}</small></div>
    <button data-remove-attachment="${d(n.id)}" aria-label="Remove ${d(n.name)}">${D("x")}</button></div>`}function sa(){let n=ve();if(!n)return Ke("No workstation selected","Choose a role to see its activity panels.");let e=n.panels.length?n.panels:["my_tasks","recent_artifacts"];return`<div class="section-view tasks-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.tasks.eyebrow)}</p><h1>${d(n.title)}</h1></div>
      <span class="section-count">Default view · ${d(n.todo.default_view)}</span>
    </header>
    <div class="panel-grid">
      ${e.map((t)=>Do(t,n)).join("")}
    </div>
  </div>`}function Do(n,e){if(n==="sovereignity_witness"){let t=l.machine?.checks.find((r)=>r.id==="egress"),s=l.machine?.checks.find((r)=>r.id==="sandbox"),i=l.machine?.checks.find((r)=>r.id==="api"),a=[{label:"Orchestrator API",status:i?.status??"unverified",detail:i?.detail??"Not checked"},{label:"Egress enforcement",status:t?.status??"unverified",detail:t?.detail??"Not checked"},{label:"Sandbox isolation",status:s?.status??"unverified",detail:s?.detail??"Not checked"}];return`<section class="panel">
      <header><h2>Sovereignty witness</h2><span class="badge">${d(e.policy_hash.slice(0,8))}</span></header>
      <p>What this host has actually proven. A control that has not been verified here stays labelled unverified, including during a demo.</p>
      <div class="witness-list">${a.map((r)=>`<div class="witness-row">
        <i class="${d(r.status)}"></i>
        <div><b>${d(r.label)}</b><small>${d(r.detail)}</small></div>
        <span>${d(kt(r.status).toUpperCase())}</span>
      </div>`).join("")}</div>
      <div class="witness-facts">
        <span>Autonomy <b>${d(e.autonomy)}</b></span>
        <span>Citations <b>${d(e.citations)}</b></span>
        <span>Refusal <b>${d(e.refusal_policy)}</b></span>
        <span>Outbound <b>FORBIDDEN</b></span>
      </div>
      <p class="inline-note">Policy ${d(e.version)} · <code>${d(e.policy_hash.slice(0,16))}…</code></p>
    </section>`}if(n==="my_tasks")return`<section class="panel">
      <header><h2>Role tasks</h2><span class="badge">${d(e.todo.can_assign?"assignment enabled":"read-only")}</span></header>
      <p>This role's declared starting points. Each one is a prompt the policy already permits.</p>
      <div class="panel-list">${e.quick_tasks.length?e.quick_tasks.map((t)=>`<button class="panel-item" data-quick="${d(t.prompt)}" data-goto-work="1"><div><b>${d(t.label)}</b><small>${d(t.prompt.slice(0,120))}</small></div>${D("arrow")}</button>`).join(""):"<p class='inline-note'>This role declares no quick tasks.</p>"}</div>
    </section>`;if(n==="recent_artifacts"){let t=l.artifacts.slice(0,6);return`<section class="panel">
      <header><h2>Recent deliverables</h2><span class="badge">${t.length} shown</span></header>
      <p>Files this workstation produced, newest first.</p>
      <div class="panel-list">${t.length?t.map((s)=>`<button class="panel-item" data-download="${d(s.artifact_id)}"><div><b>${d(s.name)}</b><small>${d(fn(s.size_bytes))} · ${d(Ge(s.modified_at))}</small></div>${D("download")}</button>`).join(""):"<p class='inline-note'>No deliverables yet.</p>"}</div>
    </section>`}if(n==="evidence"){let t=l.activity.filter((s)=>s.tool==="kb_search"||s.tool==="read_file");return`<section class="panel">
      <header><h2>Evidence retrieved</h2><span class="badge">from the audit trail</span></header>
      <p>Retrieval calls recorded for this host. A panel cannot show a tool call that was not audited.</p>
      <div class="panel-list">${t.length?t.map((s)=>`<div class="panel-item static"><div><b>${d(s.tool)}</b><small>${d(String(s.args.query??s.args.path??""))}</small></div><span>${d(Ge(s.ts))}</span></div>`).join(""):"<p class='inline-note'>No retrieval has been recorded yet.</p>"}</div>
    </section>`}if(n==="router_decision"){let t=l.router;return`<section class="panel">
      <header><h2>Last routing decision</h2>${t?ue(t.task_class,"live"):ue("Waiting","off")}</header>
      ${t?`<div class="route-card"><small>${d(t.task_class)}</small><b>${d(t.model)}</b>
        <p>${d(t.reason)}</p>
        <div><span>Lane</span><strong>${d(t.lane??"gpu")}</strong></div>
        <div><span>Confidence (indicative)</span><strong>${Math.round((t.confidence??0)*100)}%</strong></div>
        ${t.override_warning?`<em>${d(t.override_warning)}</em>`:""}</div>`:'<p class="inline-note">The selected model and its reason appear here after the first run.</p>'}
    </section>`}if(n==="policy")return`<section class="panel">
      <header><h2>Enforced policy</h2><span class="badge">server side</span></header>
      <div class="policy-facts">
        <span><small>Allowed tools</small>${e.tools_allowed.length}</span>
        <span><small>Denied tools</small>${e.tools_denied.length}</span>
        <span><small>Citations</small>${d(e.citations)}</span>
        <span><small>Refusal</small>${d(e.refusal_policy)}</span>
      </div>
      <code class="panel-hash">${d(e.policy_hash)}</code>
    </section>`;if(n==="sandbox_runs"){let t=l.activity.filter((s)=>s.tool==="exec_sandbox"||s.tool==="run_tests");return`<section class="panel">
      <header><h2>Sandbox runs</h2><span class="badge">${t.length} recorded</span></header>
      <p>Generated code only executes when the Docker sandbox is active. Command isolation still needs target validation.</p>
      <div class="panel-list">${t.length?t.map((s)=>`<div class="panel-item static"><div><b>${d(s.tool)}</b><small>${d(String(s.args.cmd??""))}</small></div><span>${d(Ge(s.ts))}</span></div>`).join(""):"<p class='inline-note'>No sandbox execution has been recorded.</p>"}</div>
    </section>`}return`<section class="panel"><header><h2>${d(lt(n))}</h2></header><p class="inline-note">This panel has no renderer in this build.</p></section>`}function ia(){let n=new Set(l.roles.map((s)=>s.id)),e=l.roleDiagnostics.filter((s)=>!s.loaded),t=l.roleDiagnostics.filter((s)=>s.loaded&&!n.has(s.id));return`<div class="section-view roles-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.roles.eyebrow)}</p><h1>${d(Z.roles.title)}</h1></div>
      <span class="section-count">${l.roles.length} assigned · ${l.roleDiagnostics.length} on disk</span>
    </header>
    <div class="roles-body">
      <div class="role-library">
        ${l.roles.map(Lo).join("")||Ke("No roles assigned","This account has no role bundle. An administrator assigns roles at account creation; a role folder added later needs assigning too.")}
      </div>
      <aside class="foundry-panel">
        <span class="eyebrow">Role foundry</span>
        <h2>Compile a role for this organisation.</h2>
        <p>Answer the mission, pick the grants, review the generated YAML, and
        install it as a draft. The server clamps every grant to what this
        appliance already permits, so a new role can only narrow authority.
        Nothing is runnable until an administrator approves it.</p>
        <button class="primary full" data-action="open-foundry">${D("plus")} Open the role compiler</button>
        <div class="foundry-status">
          <div><span>Loaded</span><b>${l.roleDiagnostics.filter((s)=>s.loaded).length}</b></div>
          <div><span>Failed to load</span><b class="${e.length?"bad":""}">${e.length}</b></div>
          <div><span>Not assigned</span><b>${t.length}</b></div>
        </div>
        ${e.length?`<div class="foundry-errors">
          <b>Bundles that will not load</b>
          ${e.map((s)=>`<div><code>${d(s.id)}</code><small>${d(s.error??"")}</small></div>`).join("")}
        </div>`:""}
        ${t.length?`<div class="foundry-errors">
          <b>On disk but not assigned to this account</b>
          ${t.map((s)=>`<div><code>${d(s.id)}</code><small>${d(s.status??"")}</small></div>`).join("")}
        </div>`:""}
        <button class="secondary full" data-action="refresh-roles">${D("refresh")} Re-scan role folders</button>
      </aside>
    </div>
  </div>`}function Lo(n){let e=n.warnings??[];return`<article class="role-card ${n.id===l.personaId?"selected":""}">
    <header>
      <span class="role-avatar">${d(Wi(n))}</span>
      <span><b>${d(n.title)}</b><small>${d(n.persona)}</small></span>
      <em class="${n.selectable===!1?"bad":""}">${d(n.selectable===!1?n.status:n.autonomy)}</em>
    </header>
    <p>${d(n.subtitle||n.description)}</p>
    <div class="role-tags">${n.tools_allowed.slice(0,6).map((t)=>`<span>${d(t)}</span>`).join("")}${n.tools_allowed.length>6?`<span>+${n.tools_allowed.length-6}</span>`:""}</div>
    ${n.honesty.length?`<div class="role-honesty"><b>Honesty rules</b>${n.honesty.slice(0,4).map((t)=>`<span>${d(lt(t))}</span>`).join("")}</div>`:""}
    ${e.length?`<div class="role-warnings">${e.map((t)=>`<small>${d(t)}</small>`).join("")}</div>`:""}
    <footer>
      <code>${d($t(n.policy_hash))}</code>
      <button class="secondary" data-persona="${d(n.id)}" ${n.selectable===!1?"disabled":""}>${n.id===l.personaId?"Active":n.selectable===!1?"Not runnable":"Use role"}</button>
    </footer>
  </article>`}function aa(){let n=l.registry,e=n?.model_advice??l.machine?.model_advice??[],t=e.filter((s)=>s.verdict==="recommended");return`<div class="section-view models-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.models.eyebrow)}</p><h1>${d(Z.models.title)}</h1></div>
      <span class="section-count">${n?.eligible_models.length??0} eligible of ${n?.models.length??0} registered</span>
    </header>
    <div class="models-body">
      <section class="decision-banner">
        <div>
          <span class="eyebrow">Decision stack</span>
          <h2>Rules → optional classifier → registry → persona policy</h2>
          <p class="inline-note">${d(n?.decision_engines.authority??"Routing authority loads from the registry.")}</p>
        </div>
        <div class="decision-pills">
          <span>Laya <b>${d(n?.decision_engines.laya??"unknown")}</b></span>
          <span>Needle <b>${d(n?.decision_engines.needle??"unknown")}</b></span>
          <span>Registry <b>model authority</b></span>
        </div>
      </section>

      <section class="profile-panel">
        <div>
          <span class="eyebrow">Execution profile</span>
          <h2>${d(n?.profile.label??l.machine?.profile.label??"Not probed")}</h2>
          <p>${d(n?.profile.reason??l.machine?.profile.reason??"Run a machine check.")}</p>
        </div>
        <div class="profile-facts">
          <span><small>Source</small>${d(n?.profile.source??"unknown")}</span>
          <span><small>Probe says</small>${d(n?.profile.probe_says??"unknown")}</span>
          <span><small>VRAM detected</small>${d(String(n?.profile.vram_gb??0))} GB</span>
          <span><small>VRAM budget</small>${d(String(n?.vram_budget_gb??0))} GB</span>
        </div>
        ${n?.profile.probe_disagrees?'<p class="warn-line">The operator override disagrees with the local probe. Runs use the override; the probe result is recorded above.</p>':""}
      </section>

      ${t.length?`<section class="recommend-block">
        <header class="block-head"><div><h2>Recommended for this host</h2><p>The router prefers these. Every recommendation names the reason it was chosen.</p></div></header>
        <div class="recommend-grid">${t.slice(0,6).map((s)=>`<article class="recommend-card">
          <b>${d(s.id)}</b>
          <span class="fit fits">${d(fs(s.verdict))}</span>
          <p>${d(s.reason)}</p>
          <small>${d(s.license||"licence not recorded")} · ${d(s.devices.join("/"))}</small>
        </article>`).join("")}</div>
      </section>`:""}

      <section class="models-block">
        <header class="block-head"><div><h2>Registry</h2><p>${d(n?.note??"Only approved checkpoints are eligible for a run.")}</p></div></header>
        <div class="model-table">
          <div class="model-table-head"><span>Model / lane</span><span>Placement</span><span>Fit</span><span>Lifecycle</span></div>
          ${(n?.models??[]).map((s)=>Io(s,e)).join("")||ws(5,"model-skeleton")}
        </div>
      </section>
    </div>
  </div>`}function Io(n,e){let t=Gi(e,n.id),s=l.registry?.inference.models_pulled??[],i=(l.registry?.eligible_models??[]).includes(n.id);return`<article class="model-row">
    <div><b>${d(n.id)}</b><small>${d(n.family||n.provider)} · ${d(n.capabilities.join(" / "))} · ${d(n.quant)}</small></div>
    <span class="devices">${n.devices.map((a)=>`<i class="${a}">${a.toUpperCase()}</i>`).join("")}</span>
    <span class="fit ${t?Ki(t.verdict):"missing"}">${d(t?fs(t.verdict):"No advice")}</span>
    <span class="model-state ${i?"ready":"missing"}">${d(i?s.includes(n.id)?"Staged":"Approved":n.status)}</span>
    <p class="model-reason">${d(t?.reason??n.notes)}</p>
  </article>`}function ra(){let n=l.machine,e=n?.checks.find((s)=>s.id==="egress"),t=n?.checks.find((s)=>s.id==="sandbox");return`<div class="section-view onboard-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.onboard.eyebrow)}</p><h1>${d(Z.onboard.title)}</h1></div>
      <button class="secondary" data-action="wizard-open">${D("onboard")} Run setup walkthrough</button>
    </header>
    <div class="onboard-body">
      <section class="machine-panel">
        <header class="block-head"><div><h2>Check your machine</h2><p>This probe runs locally and reports its own inputs. Fit is an estimate, not a benchmark.</p></div>
          <button class="secondary" data-action="machine-check">${D("refresh")} Re-check</button></header>
        ${n?`<div class="machine-grid">
          ${mn("CPU",`${n.cpu.name} · ${n.cpu.logical_cores} logical cores`,"pass")}
          ${mn("Memory",`${n.memory_gb} GB detected`,n.memory_gb>=12?"pass":"warning")}
          ${mn("GPU",n.gpu.name?`${n.gpu.name} · ${n.gpu.vram_gb} GB VRAM`:"No usable NVIDIA GPU detected",n.gpu.usable?"pass":"warning")}
          ${mn("Disk",`${n.disk.free_gb} GB free of ${n.disk.total_gb} GB`,n.disk.free_gb>=20?"pass":"fail")}
          <div class="profile-recommendation">
            <span>Recommended profile</span>
            <b>${d(n.profile.label)}</b>
            <p>${d(n.profile.reason)}</p>
            <small>Source: ${d(n.profile.source)} · probe says ${d(n.profile.probe_says)}</small>
          </div>
          ${n.checks.map(Ji).join("")}
        </div>`:ws(6)}
      </section>

      <section class="contract-panel">
        <header class="block-head"><div><h2>Operating contract</h2><p>What this workstation promises, and what it does not.</p></div></header>
        <div class="contract-grid">
          <article><b>Local by construction</b><p>The browser, API, model runtime, knowledge index and audit trail are designed for one machine. No cloud model fallback exists in the code path.</p></article>
          <article><b>Human authority</b><p>Every current role is report-only at autonomy L1. Generated documents require review and signature; the signature block is left blank on purpose.</p></article>
          <article><b>Evidence is a gate</b><p>If approved documents do not contain the answer, the role refuses instead of filling the gap from model memory.</p></article>
          <article><b>Claims match checks</b><p>Unverified sandboxing or firewall enforcement is labelled unverified —¢¬ including during a demo.</p></article>
        </div>
        <div class="guardrail-table">
          <div><span>Cloud model fallback</span><b>FORBIDDEN</b><small>Hard-coded product rule</small></div>
          <div><span>Telemetry</span><b>DISABLED</b><small>Application contract</small></div>
          <div><span>Sandbox network</span><b>NONE</b><small>Required command policy</small></div>
          <div><span>Host egress enforcement</span><b class="${e?.status==="pass"?"":"unverified"}">${e?.status==="pass"?"VERIFIED":"UNVERIFIED HERE"}</b><small>Run the Govern drill</small></div>
          <div><span>Sandbox isolation</span><b class="${t?.status==="pass"?"":"unverified"}">${d((t?.status??"unverified").toUpperCase())}</b><small>${d(t?.detail??"Not checked")}</small></div>
          <div><span>Human sign-off</span><b>REQUIRED</b><small>All current personas are L1</small></div>
        </div>
      </section>

      <section class="limitations-panel">
        <header class="block-head"><div><h2>Stated limitations</h2><p>Reported by the server, not by the interface.</p></div></header>
        <ul>${(n?.limitations??["Run a machine check to load the limitation list."]).map((s)=>`<li>${d(s)}</li>`).join("")}</ul>
      </section>

      <section class="innovation-panel">
        <header class="block-head"><div><h2>Durable innovations</h2><p>The three additions this build is responsible for, with their live status. A feature that cannot report its own state is not finished.</p></div></header>
        ${No()}
      </section>
    </div>
  </div>`}function No(){let n=l.registry?.knowledge_lanes,e=n?.okf?.available,t=l.registry?.vision_models??[];return`<div class="innovation-strip">${[{id:"NEW-T1",name:"Tiled read + double-read verifier",body:"A scanned page is read in overlapping bands, then read again independently. Contested values are reported as disagreements, never silently resolved.",state:"two passes, agreement scored"},{id:"NEW-T2",name:"Cross-model agreement score",body:"When a second vision checkpoint is registered, both reads are compared on extracted values, not prose. A low score routes the page to human review.",state:t.length>1?`${t.length} vision models: ${t.join(", ")}`:"single vision model — agreement is read-1 vs read-2 only"},{id:"NEW-T3",name:"Pre-flight plan validator",body:"The plan is checked against the role's real step budget, tool grants and artefact conflicts before the operator approves it, and again after any edit.",state:"shown on every plan gate"},{id:"OKF",name:"Curated knowledge lane",body:"Whole curated concepts with owner, revision and exact line locators, preferred over raw evidence on a strong match and refused on a weak one.",state:e?`${n?.okf?.concepts??0} concepts staged under kb/okf/`:"no concepts staged — raw evidence lane only"}].map((i)=>`<article>
      <b>${d(i.id)}</b>
      <h3>${d(i.name)}</h3>
      <p>${d(i.body)}</p>
      <small>${d(i.state)}</small>
    </article>`).join("")}</div>`}function oa(){let n=l.machine,e=n?.profile??l.registry?.profile,t=l.drill,s=ve();return`<div class="section-view govern-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.govern.eyebrow)}</p><h1>${d(Z.govern.title)}</h1></div>
      <span class="section-count">${e?d(e.label):"not probed"}</span>
    </header>
    <div class="govern-body">
      <section class="govern-block">
        <header class="block-head"><div><h2>Placement</h2><p>Where runs execute, and on whose authority.</p></div></header>
        <div class="placement-grid">
          <article><span>Active lane</span><b>${d(e?.label??"unknown")}</b><p>${d(e?.reason??"Run a machine check.")}</p></article>
          <article><span>Decided by</span><b>${d(e?.source??"unknown")}</b><p>${e?.probe_disagrees?"Operator override is active and disagrees with the local probe.":"The local probe and the active profile agree."}</p></article>
          <article><span>Detected VRAM</span><b>${d(String(e?.vram_gb??0))} GB</b><p>Budget for selection is ${d(String(l.registry?.vram_budget_gb??0))} GB. A model over budget is used with an explicit runtime swap, never silently.</p></article>
        </div>
        <p class="inline-note">The CPU-only, hybrid and GPU-only lanes are driven by the <code>devices</code> field in <code>models/registry.yaml</code>. One codebase serves a laptop and a server without a fork.</p>
      </section>

      <section class="govern-block">
        <header class="block-head"><div><h2>Egress enforcement</h2><p>One server-owned target. The verdict separates policy refusal from a network that is simply down.</p></div>
          <button class="secondary" data-action="drill">${D("shield"in bs?"shield":"govern")} Run fixed egress drill</button></header>
        ${t?`<div class="drill-result ${t.verdict}">
          <div><span class="eyebrow">Verdict</span><b>${d(t.verdict==="egress_reachable"?"EGRESS REACHABLE":"BLOCKED · UNVERIFIED")}</b></div>
          <p>${d(t.meaning)}</p>
          <div class="drill-facts"><span>Target <code>${d(t.target)}</code></span><span>Evidence <code>${d(t.evidence)}</code></span></div>
        </div>`:'<p class="inline-note">No drill has been run in this session. The drill attempts exactly one fixed public address and records the outcome in the audit chain.</p>'}
      </section>

      <section class="govern-block">
        <header class="block-head"><div><h2>Control checks</h2><p>Server-reported status. A check that has not been proven on this host stays unverified.</p></div></header>
        <div class="check-table">${(n?.checks??[]).map(Ji).join("")||ws(3)}</div>
      </section>

      <section class="govern-block">
        <header class="block-head"><div><h2>Active policy</h2><p>The bundle that governs the selected role, with its hash.</p></div></header>
        ${s?`<div class="policy-detail">
          <div class="policy-head"><div><span>Policy ${d(s.version)} · status ${d(s.status)}</span><b>${d(s.title)}</b></div><code>${d($t(s.policy_hash))}</code></div>
          <div class="policy-cols">
            <div><span>Allowed tools</span>${s.tools_allowed.map((i)=>`<code>${d(i)}</code>`).join("")||"<small>none</small>"}</div>
            <div><span>Denied tools</span>${s.tools_denied.map((i)=>`<code>${d(i)}</code>`).join("")||"<small>none</small>"}</div>
            <div><span>Readable scope</span>${s.reads.map((i)=>`<code>${d(i)}</code>`).join("")||"<small>not declared</small>"}</div>
            <div><span>Denied paths</span>${s.denied_paths.map((i)=>`<code>${d(i)}</code>`).join("")||"<small>none</small>"}</div>
          </div>
          ${s.verifier.length?`<div class="policy-rules"><b>Verifier rules</b>${s.verifier.map((i)=>`<span>${d(lt(i))}</span>`).join("")}</div>`:""}
          ${s.honesty.length?`<div class="policy-rules"><b>Honesty rules</b>${s.honesty.map((i)=>`<span>${d(lt(i))}</span>`).join("")}</div>`:""}
        </div>`:'<p class="inline-note">Select a role to inspect the policy that will govern its runs.</p>'}
      </section>
    </div>
  </div>`}function la(){let n=l.auditState,e=l.checkpoint;return`<div class="section-view audit-view">
    <header class="view-head">
      <div><p class="eyebrow">${d(Z.audit.eyebrow)}</p><h1>${d(Z.audit.title)}</h1></div>
      <span class="section-count">${l.audit.length} recent records</span>
    </header>
    <div class="audit-toolbar">
      <div>
        <span class="audit-state ${n?n.valid?"valid":"invalid":""}">
          ${n?n.valid?"CHAIN VALID":n.truncated?"TRUNCATION DETECTED":"CHAIN INVALID":"NOT CHECKED"}
        </span>
        <p>${n?`${n.records_checked} chained record(s) verified against a separate anchor file${n.legacy_records?` · ${n.legacy_records} pre-chain record(s) skipped`:""}. ${d(n.detail??"")}`:"SHA-256 chain plus a separate head anchor. The anchor is what makes suffix truncation detectable."}</p>
      </div>
      <button class="secondary" data-action="verify-audit">${D("check")} Verify chain</button>
      <button class="secondary" data-action="checkpoint">${D("download")} Server checkpoint</button>
    </div>
    ${n&&!n.valid?`<div class="audit-alert">
      <b>${n.truncated?"Records were removed or rewritten.":"A record failed verification."}</b>
      <p>${d(n.detail??"")} Failed at <code>${d(String(n.failed_record??"unknown"))}</code>. The server also refuses new appends while the tail is broken, so this is not being papered over.</p>
    </div>`:""}
    ${e?`<div class="checkpoint-panel">
      <div><span class="eyebrow">Server checkpoint</span><b>${d(e.head_hash.slice(0,24))}…¢¬¦</b></div>
      <p>${d(e.limitation)}</p>
      <small>Issued ${d(e.issued_at)} · anchor <code>${d(e.anchor_file)}</code> · ${d(e.algorithm)}</small>
    </div>`:""}
    <div class="audit-table">
      <div class="audit-head"><span>Time / event</span><span>Seq</span><span>Actor</span><span>Decision</span><span>Hash</span></div>
      ${l.audit.map(Fo).join("")||Ke("No activity yet","Governed actions appear here as they are recorded.")}
    </div>
  </div>`}function Fo(n){let e=n.reason??n.tool??n.task??n.event;return`<article class="audit-row">
    <div><b>${d(n.event)}</b><small>${d(Ge(n.ts))}</small></div>
    <span class="seq">${n.sequence??"—¢¬"}</span>
    <span>${d(n.actor??n.persona??"system")}</span>
    <span>${d(String(e))}</span>
    <code title="${d(n.hash??"")}">${d($t(n.hash??""))}</code>
  </article>`}function da(n,e){let t=n==="left",s=t?l.railContext:l.railInspector,i=t?l.railWidthLeft:l.railWidthRight;return`<div class="rail-resizer rail-resizer-${n}" data-resize="${n}"
    role="separator" tabindex="0" aria-orientation="vertical"
    aria-label="${d(e)}" aria-valuenow="${i}"
    title="Drag to resize. Double-click to ${s?"collapse":"expand"}."></div>`}function ca(){let n=ve(),e=l.machine?.profile??l.registry?.profile,t=dt(),s=l.railContext;return`<aside class="explorer ${s?"":"rail-closed"} ${l.mobilePanel==="explorer"?"mobile-open":""}">
    <div class="explorer-head"><span>Context</span>
      <button class="icon-button rail-toggle" data-action="toggle-rail-context"
        aria-expanded="${s}" aria-label="${s?"Collapse context panel":"Expand context panel"}"
        title="${s?"Collapse context panel":"Expand context panel"}">${D(s?"chevron-left":"chevron-right")}</button>
      <button class="icon-button mobile-only" data-action="close-panels" aria-label="Close context panel">${D("x")}</button>
    </div>
    ${ko()}
    ${da("left","Resize the context panel")}
    <div class="rail-body" id="context-body">
    
    <section class="context-block">
      <label for="persona-select">Workstation persona</label>
      <select id="persona-select" ${t.length?"":"disabled"}>
        ${t.map((i)=>`<option value="${d(i.id)}" ${i.id===l.personaId?"selected":""}>${d(i.title)}</option>`).join("")}
      </select>
      
      ${n?`<p class="context-meta">${d(n.subtitle)}</p>`:"<p>No role is assigned to this account.</p>"}
      ${e?`<p class="context-chip" title="${d(e.reason)}">
        ${d(e.label)}</p>`:""}
      ${l.roles.length!==t.length?`<p class="warn-line">${l.roles.length-t.length} assigned role(s) are not selectable and are hidden here.</p>`:""}
    </section>
    
    ${l.attachments.length?`<section class="context-block">
      <label>Attached evidence</label>
      <div id="attachment-list" class="attachment-list">${l.attachments.map(_n).join("")}</div>
    </section>`:`<div id="attachment-list" class="attachment-list sr-only">${l.attachments.map(_n).join("")}</div>`}
    ${l.events.length||l.running||l.pendingPlan?`<section class="context-block trace-controls">
      <label>Run detail</label>
      <div class="trace-chips">
        ${[["showTrace","Route"],["showTools","Tools"],["showAgents","Steps"]].map(([i,a])=>`<label class="trace-chip${l[i]?" on":""}">
            <input type="checkbox" data-toggle="${i}" ${l[i]?"checked":""}>
            <i aria-hidden="true"></i><span>${a}</span>
          </label>`).join("")}
      </div>
    </section>`:""}
    </div>
    ${s?"":`<button class="rail-tab" data-action="toggle-rail-context"
      aria-label="Expand context panel" title="Expand context panel">
      <span>Context</span>${D("chevron-right")}</button>`}
  </aside>`}function xs(){let n=ve(),e=l.router,t=l.machine?.checks.find((o)=>o.id==="egress"),s=l.machine?.checks.find((o)=>o.id==="sandbox"),i=l.machine?.profile??l.registry?.profile,a=e?.confidence??0,r=l.railInspector;return`<aside class="inspector ${r?"":"rail-closed"} ${l.mobilePanel==="inspector"?"mobile-open":""}">
    <div class="inspector-head"><span>Run inspector</span>
      <button class="icon-button rail-toggle" data-action="toggle-rail-inspector"
        aria-expanded="${r}" aria-label="${r?"Collapse run inspector":"Expand run inspector"}"
        title="${r?"Collapse run inspector":"Expand run inspector"}">${D(r?"chevron-right":"chevron-left")}</button>
      <button class="icon-button mobile-only" data-action="close-panels" aria-label="Close run inspector">${D("x")}</button>
    </div>
    ${da("right","Resize the run inspector")}
    <div class="rail-body" id="inspector-body">
    <section class="inspector-section model-section">
      <header><span>Model</span>${l.model==="auto"?ue("Automatic","live"):ue("Pinned","warn")}</header>
      <div class="model-control">
        <label class="sr-only" for="model-select">Model for this run</label>
        <select id="model-select">
          <option value="auto" ${l.model==="auto"?"selected":""}>Auto · router decides and explains</option>
          ${(l.registry?.models??[]).map((o)=>{let u=(l.registry?.eligible_models??[]).includes(o.id)?"":` · ${o.status}`;return`<option value="${d(o.id)}" ${o.id===l.model?"selected":""}>${d(o.id)}${d(u)}</option>`}).join("")}
        </select>
        
        ${i?`<p class="context-chip" title="${d(i.reason)}">${d(i.label)}</p>`:""}
      </div>
    </section>
    
    ${e?`<section class="inspector-section">
      <header><span>Routing confidence</span>${ue(a>=0.7?"High":"Review",a>=0.7?"live":"warn")}</header>
      <div class="inspector-line"><span>Indicative</span><b>${Math.round(a*100)}%</b></div>
      ${e.override_warning?`<p class="inspector-copy warn-line">${d(e.override_warning)}</p>`:""}
    </section>`:""}
    <section class="inspector-section">
      <header><span>Evidence</span>${l.grounded===!0?ue("Grounded","live"):l.grounded===!1?ue("Refused","warn"):ue("Not assessed","off")}</header>
      
      ${l.grounded===!1?'<p class="inspector-copy">The final answer was refused for lack of retrieved evidence.</p>':""}
    </section>
    <section class="inspector-section">
      <header><span>Policy</span>${ue(n?.autonomy??"—¢¬",n?"live":"off")}</header>
      ${n?`<div class="inspector-line">
        <span>Tools</span><b>${n.tools_allowed.length} allowed · ${n.tools_denied.length} denied</b>
      </div>`:""}
    </section>
    <section class="inspector-section">
      <header><span>Budget</span>${l.running?ue("Live","live"):ue("Idle","off")}</header>
      ${n?`<div class="inspector-line">
        <span>This run</span><b>${l.stepBudgetApplied??l.stepBudget??n.loop_budget.steps} steps · ${n.loop_budget.tool_calls} tools · ${n.loop_budget.wall_clock_s}s</b>
      </div>
      
      ${l.stepBudgetSource&&l.stepBudgetSource!=="role_default"?`<p class="budget-source">${d(ms(l.stepBudgetSource))}${l.stepBudget!==void 0&&l.stepBudget!==n.loop_budget.steps?` · you asked for ${l.stepBudget}`:""}</p>`:""}`:""}
    </section>
    
    ${s&&s.status!=="pass"||t&&t.status!=="pass"?`<section class="inspector-section">
        <header><span>Host controls</span>${ue("Check","warn")}</header>
        <div class="control-list">
          ${s&&s.status!=="pass"?`<div><i class="${d(s.status)}"></i><span>Sandbox</span><b>${d(kt(s.status))}</b></div>`:""}
          ${t&&t.status!=="pass"?`<div><i class="${d(t.status)}"></i><span>Egress</span><b>${d(kt(t.status))}</b></div>`:""}
        </div>
        <button class="ghost full" data-tab="govern">Review on Govern</button>
      </section>`:""}
    </div>
    ${r?"":`<button class="rail-tab" data-action="toggle-rail-inspector"
      aria-label="Expand run inspector" title="Expand run inspector">
      ${D("chevron-left")}<span>Inspector</span></button>`}
  </aside>`}var Qi=[{id:"identity",label:"Mission"},{id:"grants",label:"Grants"},{id:"review",label:"Review"},{id:"done",label:"Install"}];function ua(){let n=l.foundry;if(!n.open)return"";let e=Qi.findIndex((t)=>t.id===n.step);return`<div class="foundry-overlay" data-action="close-foundry">
    <section class="foundry-dialog" role="dialog" aria-modal="true" aria-label="Role Foundry">
      <header class="foundry-head">
        <div>
          <p class="eyebrow">Role foundry</p>
          <h2>Compile a role for this organisation</h2>
          <p class="foundry-note">Two YAML bundles, validated against the
          organisation's existing grants. The server decides status and
          autonomy; this form cannot raise either.</p>
        </div>
        <button class="icon-button" data-action="close-foundry" aria-label="Close">${D("close")}</button>
      </header>
      <ol class="foundry-steps">${Qi.map((t,s)=>`<li class="${t.id===n.step?"current":""} ${s<e?"done":""}"><span>${s+1}</span>${d(t.label)}</li>`).join("")}</ol>
      <div class="foundry-body">${zo()}</div>
      ${jo()}
    </section>
  </div>`}function zo(){let n=l.foundry;if(n.error)return`<div class="foundry-error">
      <b>The compiler is not available to this account.</b>
      <p>${d(n.error)}</p>
      <p class="inline-note">Compiling a role grants an agent filesystem and
      tool permissions, so it is restricted to the appliance administrator.
      A non-admin sees the installed bundles and their diagnostics below.</p>
    </div>`;if(n.step==="identity")return Bo();if(n.step==="grants")return qo();if(n.step==="review")return Ho();return Uo()}function Bo(){let n=l.foundry.form,e=(t,s,i,a,r=!1)=>`
    <label class="field">
      <span>${d(s)}</span>
      ${r?`<textarea id="fr-${t}" rows="3" placeholder="${d(a)}">${d(String(n[i]??""))}</textarea>`:`<input id="fr-${t}" value="${d(String(n[i]??""))}" placeholder="${d(a)}" autocomplete="off">`}
      <small>${d(a)}</small>
    </label>`;return`<div class="foundry-fields">
    ${e("role_id","Role id","role_id","lowercase-with-dashes — this names the folder on disk")}
    ${e("title","Title","title","What the operator sees in the role picker")}
    ${e("owner","Accountable owner","owner","The person or department that owns this role")}
    <label class="field"><span>Persona</span>
      <textarea id="fr-persona" rows="3">${d(n.persona)}</textarea>
      <small>How the agent should behave. This shapes tone, not permissions.</small>
    </label>
    ${e("description","Description","description","One line: what this role is for",!0)}
  </div>`}function qo(){let n=l.foundry,e=n.catalogue;if(!e)return"<p class='inline-note'>Loading the grant catalogue…</p>";let t=new Set(e.ceiling_tools),s=new Set(n.form.tools_allowed),i=new Set(n.form.reads);return`<div class="foundry-grants">
    <section>
      <h3>Tools</h3>
      <p class="inline-note">A new role may not claim a tool that no installed
      role already holds, so this menu can only ever narrow what the
      organisation can do. ${t.size} of ${e.tools.length} tools are
      already granted somewhere on this appliance.</p>
      <div class="grant-list">${e.tools.map((a)=>{let r=t.has(a.name);return`<label class="grant ${r?"":"blocked"} ${s.has(a.name)?"on":""}">
          <input type="checkbox" data-grant="tool" value="${d(a.name)}" ${r?"":"disabled"} ${s.has(a.name)?"checked":""}>
          <span><b>${d(a.name)}</b><small>${d(a.why)}</small></span>
          <em>${r?d(a.tier):"not granted here"}</em>
        </label>`}).join("")}</div>
    </section>
    <section>
      <h3>Readable corpus</h3>
      <p class="inline-note">Paths the role may read. Writes stay confined to
      <code>workspace/</code> and <code>outputs/</code> regardless, and
      ${d(e.default_denied.join(", "))} are denied in every compiled
      role.</p>
      <div class="grant-list">${e.path_roots.map((a)=>`<label class="grant ${i.has(a.path)?"on":""}">
        <input type="checkbox" data-grant="read" value="${d(a.path)}" ${i.has(a.path)?"checked":""}>
        <span><b>${d(a.path)}</b><small>${d(a.why)}</small></span>
      </label>`).join("")}</div>
    </section>
    <section>
      <h3>Honesty and refusal</h3>
      <div class="foundry-fields">
        <label class="field"><span>Citations</span>
          <select id="fr-citations">${["required","optional","never"].map((a)=>`<option value="${a}" ${n.form.citations===a?"selected":""}>${a}</option>`).join("")}</select>
        </label>
        <label class="field"><span>Refusal policy</span>
          <select id="fr-refusal">${["strict","advisory"].map((a)=>`<option value="${a}" ${n.form.refusal_policy===a?"selected":""}>${a}</option>`).join("")}</select>
        </label>
      </div>
    </section>
  </div>`}function Ho(){let e=l.foundry.compiled;if(!e)return"<p class='inline-note'>Nothing compiled yet.</p>";return`<div class="foundry-review">
    ${e.warnings.length?`<div class="foundry-warnings">${e.warnings.map((t)=>`<p>${d(t)}</p>`).join("")}</div>`:""}
    ${e.findings.length?`<div class="foundry-findings">${e.findings.map((t)=>`<p><b>${d(lt(t.code))}</b> ${d(t.detail)}</p>`).join("")}</div>`:""}
    <div class="foundry-locked">
      <b>Fixed by the server</b>
      <div><span>status</span><code>${d(e.policy.status)}</code></div>
      <div><span>autonomy</span><code>${d(e.policy.autonomy)}</code></div>
      <p>A draft is not in the selectable set, so nothing runs under this role
      until you approve it as a separate, audited step.</p>
    </div>
    <div class="foundry-yaml">
      <h3>role.yaml</h3>
      <pre>${d(e.role_yaml)}</pre>
      <h3>workstation.yaml</h3>
      <pre>${d(e.workstation_yaml)}</pre>
    </div>
  </div>`}function Uo(){let e=l.foundry.installed;if(!e)return"<p class='inline-note'>Nothing installed yet.</p>";return`<div class="foundry-done">
    <b>${d(e.role_id)} is installed as a draft.</b>
    <p>It is on disk and visible in diagnostics, but not selectable. Approving
    it is what grants authority, and both steps are in the audit trail.</p>
    <div class="foundry-locked">
      <div><span>policy hash</span><code>${d($t(e.policy_hash))}</code></div>
      <div><span>grants</span><code>${d(e.tools_allowed.join(", "))}</code></div>
    </div>
    <button class="primary" data-action="approve-role" data-role-id="${d(e.role_id)}">Approve and grant authority</button>
  </div>`}function jo(){let n=l.foundry;if(n.error)return'<footer class="foundry-foot"><button class="secondary" data-action="close-foundry">Close</button></footer>';let e=n.busy?"disabled":"";if(n.step==="identity")return`<footer class="foundry-foot">
    <button class="secondary" data-action="close-foundry">Cancel</button>
    <button class="primary" data-action="foundry-next" ${e}>Continue to grants</button></footer>`;if(n.step==="grants")return`<footer class="foundry-foot">
    <button class="secondary" data-action="foundry-back">Back</button>
    <button class="primary" data-action="foundry-compile" ${e}>Compile and review</button></footer>`;if(n.step==="review")return`<footer class="foundry-foot">
    <button class="secondary" data-action="foundry-back">Back</button>
    <button class="primary" data-action="foundry-install" ${e}>Install as draft</button></footer>`;return`<footer class="foundry-foot">
    <button class="secondary" data-action="close-foundry">Close</button>
    <button class="primary" data-action="refresh-roles">Re-scan role folders</button></footer>`}var vn="karkhana_onboarding_v3",E=document.querySelector("#app"),pa,Rs;function N(n,e="info"){let t=document.querySelector("#toast");if(!t)return;t.textContent=n,t.dataset.tone=e,t.classList.add("visible"),window.clearTimeout(pa),pa=window.setTimeout(()=>t.classList.remove("visible"),4200)}function B(n,e=!1){let t=document.querySelector(e?"#sr-alert":"#sr-status");if(t)t.textContent=n}function Ms(n){if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;wt.fromTo(n,{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:0.34,stagger:0.035,ease:"power2.out",clearProps:"all"})}function ee(n){if(n instanceof jt)return{message:n.message,next:n.next??null};return{message:n instanceof Error?n.message:"Unexpected local error."}}function Vo(){let n=ve();return`<div class="workbench">
    <header class="topbar">
      <a class="brand compact" href="#" aria-label="KARKHANA"><span class="brand-mark">K</span><span>KARKHANA</span></a>
      <nav class="primary-nav" aria-label="Primary">
        ${Object.keys(Z).map((e)=>`
          <button data-tab="${e}" class="${l.tab===e?"active":""}"
            aria-current="${l.tab===e?"page":"false"}">${Z[e].label}</button>`).join("")}
      </nav>
      <div class="top-status">
        ${ue("API",l.registry?"live":"off")}
        ${ue("Local",l.registry?.inference.ok?"live":"warn")}
        <button class="icon-button mobile-only" data-action="toggle-explorer" aria-label="Open context panel">${D("menu")}</button>
        <button class="user-menu" data-action="profile-menu">
          <span>${d(Yi(l.user?.display_name??"Local Operator"))}</span>
          <div><b>${d(l.user?.display_name??"Operator")}</b>
          <small>${d(n?.title??"No persona")}</small></div>
        </button>
      </div>
    </header>
    <div class="workspace" data-rail-l="${l.railContext?"on":"off"}" data-rail-r="${l.railInspector?"on":"off"}">
      ${ca()}
      <main class="main-view" id="main" tabindex="-1">${Wo()}</main>
      ${xs()}
    </div>
  </div>`}function Wo(){switch(l.tab){case"work":return ea();case"history":return Zi();case"files":return ta();case"tasks":return sa();case"roles":return ia();case"models":return aa();case"onboard":return ra();case"govern":return oa();case"audit":return la()}}function A(){if(l.auth==="loading"){E.innerHTML=nl();return}if(l.auth!=="ready"){E.innerHTML=sl();return}if(l.wizard){let n=el();E.innerHTML=_l(),yl(),tl(n),Zo(),Jo();return}E.innerHTML=Vo()+ua(),Tt(),Ms(Array.from(E.querySelectorAll(".timeline-item, .machine-card, .role-card")))}var Go=200,ga=480,Ko=12,_a=(n)=>n==="left"?l.railWidthLeft:l.railWidthRight,Kt=(n)=>n==="left"?l.railContext:l.railInspector;function xt(n,e){if(n==="left")l.railContext=e,sessionStorage.setItem("karkhana_rail_l",e?"1":"0");else l.railInspector=e,sessionStorage.setItem("karkhana_rail_r",e?"1":"0")}function As(n,e){let t=Math.min(ga,Math.max(Go,Math.round(e)));if(n==="left")l.railWidthLeft=t,localStorage.setItem("karkhana_w_l",String(t));else l.railWidthRight=t,localStorage.setItem("karkhana_w_r",String(t))}function Tt(){let n=E.querySelector(".workspace");if(!n)return;n.dataset.railL=l.railContext?"on":"off",n.dataset.railR=l.railInspector?"on":"off",n.style.setProperty("--rail-l",l.railContext?`${l.railWidthLeft}px`:""),n.style.setProperty("--rail-r",l.railInspector?`${l.railWidthRight}px`:"");for(let e of Array.from(E.querySelectorAll("[data-resize]"))){let t=e.dataset.resize,s=Kt(t);e.setAttribute("aria-expanded",String(s)),e.title=`Drag to resize. Double-click to ${s?"collapse":"expand"}.`}}function Yo(n,e,t){let s=t+e;if(s<=Ko){if(Kt(n))xt(n,!1),Tt();return}if(!Kt(n))xt(n,!0);As(n,s),Tt()}var Ce;E.addEventListener("pointerdown",(n)=>{let e=n.target.closest("[data-resize]");if(!e?.dataset.resize)return;n.preventDefault();let t=e.dataset.resize;Ce={side:t,startX:n.clientX,fromWidth:_a(t)},e.setPointerCapture(n.pointerId),document.body.classList.add("rail-resizing",`rail-resizing-${t}`)});E.addEventListener("pointermove",(n)=>{if(!Ce)return;let e=Ce.side==="left"?n.clientX-Ce.startX:Ce.startX-n.clientX;Yo(Ce.side,e,Ce.fromWidth)});var va=(n)=>{if(!Ce)return;try{E.querySelector(`[data-resize="${Ce.side}"]`)?.releasePointerCapture(n.pointerId)}catch{}Ce=void 0,document.body.classList.remove("rail-resizing","rail-resizing-left","rail-resizing-right"),A()};E.addEventListener("pointerup",va);E.addEventListener("pointercancel",va);E.addEventListener("dblclick",(n)=>{let e=n.target.closest("[data-resize]");if(!e?.dataset.resize)return;let t=e.dataset.resize;xt(t,!Kt(t)),Tt(),A()});E.addEventListener("keydown",(n)=>{let e=n.target.closest("[data-resize]");if(!e?.dataset.resize)return;let t=e.dataset.resize,s=n.shiftKey?48:16;if(n.key==="ArrowLeft"||n.key==="ArrowRight"){if(n.preventDefault(),!Kt(t))xt(t,!0),Tt();let i=t==="left"===(n.key==="ArrowRight");As(t,_a(t)+(i?s:-s))}else if(n.key==="Home")n.preventDefault(),xt(t,!1);else if(n.key==="End")n.preventDefault(),xt(t,!0),As(t,ga);else return;Tt(),A()});function Xo(){for(let n of E.querySelectorAll(".scan-bar-fill[data-fill]")){let e=Number(n.dataset.fill);if(Number.isFinite(e))n.style.width=`${Math.min(100,Math.max(3,e))}%`}}var Os=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;function ba(){let n=E.querySelectorAll(".scan-bar-fill[data-fill]");if(!n.length||Os())return;wt.fromTo(n,{scaleX:0,transformOrigin:"left center"},{scaleX:1,duration:0.45,ease:"power2.out",stagger:0.05,overwrite:"auto"})}function Qo(){let n=E.querySelector("#scan-pane");if(!n||Os())return;wt.fromTo(n,{autoAlpha:0.3},{autoAlpha:1,duration:0.26,ease:"power1.out",clearProps:"opacity,visibility"})}var Es=!1;function Jo(){if(Es||!E.querySelector(".scan-console"))return;if(Es=!0,Os())return;wt.timeline({defaults:{ease:"power2.out",duration:0.3}}).fromTo(".scan-term-bar",{autoAlpha:0,y:-6},{autoAlpha:1,y:0}).fromTo(".scan-chips",{autoAlpha:0},{autoAlpha:1},"-=0.18").fromTo(".scan-filters .scan-field",{autoAlpha:0,y:6},{autoAlpha:1,y:0,stagger:0.04},"-=0.2").fromTo(".scan-tr[data-scan-row]",{autoAlpha:0,x:-8},{autoAlpha:1,x:0,stagger:0.018,duration:0.22},"-=0.15").fromTo(".scan-pane",{autoAlpha:0,x:14},{autoAlpha:1,x:0},"<")}function Zo(){if(!E.querySelector(".scan-console"))return;let n=E.querySelector("#scan-search");if(n&&document.activeElement!==n)n.value=C.q;if(!E.querySelector(".scan-tr.picked"))C.sel=E.querySelector(".scan-tr[data-scan-row]")?.dataset.scanRow??null;Xo()}function el(){return{table:E.querySelector("#scan-scroll")?.scrollTop??0,pane:E.querySelector("#scan-pane")?.scrollTop??0}}function tl(n){let e=E.querySelector("#scan-scroll");if(e)e.scrollTop=n.table;let t=E.querySelector("#scan-pane");if(t)t.scrollTop=n.pane}function nl(){return`<main class="auth-shell"><section class="auth-intro">
    <a class="brand auth-brand" href="#" aria-label="KARKHANA"><span class="brand-mark">K</span><span>KARKHANA</span></a>
    <p class="eyebrow">Sovereign workbench · local only</p>
    <h1>Checking the local boundary…</h1>
    <p class="lede">${d(l.loadError??"Reading session state and host profile.")}</p>
  </section></main>`}function sl(){let n=l.auth==="setup"&&l.setupRequired;return`<main class="auth-shell">
    <section class="auth-intro anim">
      <a class="brand auth-brand" href="#" aria-label="KARKHANA home"><span class="brand-mark">K</span><span>KARKHANA</span></a>
      <p class="eyebrow">Sovereign workbench · local only</p>
      <h1>Confidential work stays on this machine.</h1>
      <p class="lede">A governed AI workstation for industrial documents, evidence-backed answers, and real deliverables. No cloud fallback. No hidden permissions.</p>
      <div class="auth-principles">
        <div><span>01</span><p><b>Explainable routing</b><br>Every model choice shows its task class and reason.</p></div>
        <div><span>02</span><p><b>Persona policy</b><br>Tools and data scope are enforced on the server.</p></div>
        <div><span>03</span><p><b>Evidence before answer</b><br>No source match means an explicit refusal.</p></div>
      </div>
    </section>
    <section class="auth-card anim" aria-labelledby="auth-title">
      ${l.setupRequired?`<div class="auth-tabs" role="tablist">
        <button class="auth-tab ${n?"active":""}" data-auth-tab="setup" role="tab" aria-selected="${n}">First-run setup</button>
        <button class="auth-tab ${!n?"active":""}" data-auth-tab="login" role="tab" aria-selected="${!n}">Sign in</button>
      </div>`:""}
      <div class="auth-card-head">
        <p class="eyebrow">${n?"Local administrator":"Operator access"}</p>
        <h2 id="auth-title">${n?"Seal this workstation":"Open your workstation"}</h2>
        <p>${n?"This account owns local approvals. Every selectable role bundle on disk is assigned to it.":"Use the account created during first-run setup."}</p>
      </div>
      <form id="auth-form" class="form-stack">
        ${n?`<label>Full name<input name="display_name" autocomplete="name" required minlength="2" maxlength="120" placeholder="Ananya Iyer"></label>
        <label>Organisation / unit<input name="organisation" autocomplete="organization" required minlength="2" maxlength="160" placeholder="Process Engineering · MRPL"></label>`:""}
        <label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="64" pattern="[A-Za-z0-9._-]+" placeholder="ananya.iyer"></label>
        <label>Password<input name="password" type="password" autocomplete="${n?"new-password":"current-password"}" required minlength="${n?12:1}" maxlength="256" placeholder="${n?"At least 12 characters":"Your local password"}"></label>
        <p id="auth-error" class="form-error" role="alert"></p>
        <button class="primary wide" type="submit">${n?"Create administrator":"Sign in locally"} ${D("arrow")}</button>
      </form>
      <p class="auth-footnote">Credentials are Argon2id-hashed. Sessions use an HttpOnly, SameSite=Strict cookie. CSRF protection is enabled for every mutation.</p>
    </section>
  </main>`}async function il(n){let e=new FormData(n),t=n.querySelector("#auth-error"),s={username:String(e.get("username")??"").trim(),password:String(e.get("password")??""),...l.auth==="setup"?{display_name:String(e.get("display_name")??"").trim(),organisation:String(e.get("organisation")??"").trim()}:{}};try{if(l.auth==="setup")l.user=await O.setup(s),B("Administrator account created. Workstation is ready.");else l.user=await O.login(s),B("Signed in locally.");l.auth="ready",l.wizard=l.auth==="ready"&&sessionStorage.getItem(vn)!=="1",await Ta(),A()}catch(i){let{message:a,next:r}=ee(i);if(i instanceof jt&&i.status===409&&l.auth==="setup"){l.setupRequired=!1,l.auth="login";let o=r?`${a} ${r}`:"This workstation is already sealed. Sign in with the existing administrator account.";B("This workstation is already sealed. Sign in instead.",!0),A();let c=E.querySelector("#auth-error");if(c)c.textContent=o;return}if(t)t.textContent=r?`${a} ${r}`:a;B(`Sign-in failed: ${a}`,!0)}}var Gt=[["Welcome","Operating contract"],["Machine","Local capabilities"],["Workstation","Persona and scope"],["Models","Confirm staging"],["Guardrails","Confirm the boundary"]],al=0,ha={run:"$",step:"·",ok:"✓",warn:"!",bad:"✗",note:"→"},Ds={recommended:"FIT",fits_with_swap:"SWAP",will_not_fit:"NO FIT",wrong_device:"DEVICE",not_approved:"UNAPPR."},ya={score:{label:"Score",mark:"▼",of:(n)=>-n.overall},speed:{label:"tok/s*",mark:"▼",of:(n)=>-(n.speed.tok_s??-1)},weights:{label:"Weights",mark:"▲",of:(n)=>n.vram_gb},need:{label:"Need",mark:"▲",of:(n)=>n.memory.required_gb}},Ts=["score","speed","weights","need"],C={q:"",fit:"all",staged:!1,lane:"all",sort:"score",pane:"notes",sel:null};function rl(){C.q="",C.fit="all",C.staged=!1,C.lane="all",C.sort="score",C.pane="notes",C.sel=null}var wa=(n)=>{let e=n.memory;return e.lane==="gpu"?e.vram_total_gb||e.vram_free_gb||0:e.ram_total_gb||e.ram_free_gb||0},$a=(n)=>{let e=wa(n);return e>0?Math.round(n.memory.required_gb/e*100):null},ol=(n)=>typeof n==="number"&&Number.isFinite(n)?n>=1024?`${Math.round(n/1024)}k`:String(n):"—",Ps=(n)=>`${n>=100?Math.round(n):n.toFixed(1)} GB`,ka=(n)=>l.registry?.models.find((e)=>e.id===n)?.provider??null;function Ls(n){let e=C.q.trim().toLowerCase(),t=n.rows.filter((i)=>{if(C.fit!=="all"&&i.verdict!==C.fit)return!1;if(C.staged&&!i.pulled)return!1;if(C.lane!=="all"&&i.memory.lane!==C.lane)return!1;if(!e)return!0;return i.id.toLowerCase().includes(e)||(ka(i.id)??"").toLowerCase().includes(e)}),s=ya[C.sort];return[...t].sort((i,a)=>s.of(i)-s.of(a)||a.overall-i.overall||i.id.localeCompare(a.id))}var Sa=(n)=>{let e=Ls(n);return e.find((t)=>t.id===C.sel)??e[0]};function ll(n){let e=n.hardware,t=Ls(n),s=Object.entries(n.lanes),i=s.filter(([,_])=>_.primary).length,a=n.rows.length-t.length,r=e?.cpu.flags,o=r?Object.entries(r).filter(([,_])=>_).map(([_])=>_.toUpperCase()).join(" ")||"none read":"",c=ya[C.sort],u=Sa(n),p=n.running?"SCANNING":n.rows.length?"READY":"IDLE",f=e?.gpu_summary.best_card_host,m=f==="inference"?"inference host":"this host",g=f==="inference";return`<div class="scan-console" data-running="${n.running?"1":"0"}">
    <div class="scan-term">
      <div class="scan-term-bar">
        <span class="scan-term-lamp" aria-hidden="true"></span>
        <span class="scan-term-title">KARKHANA HARDWARE TELEMETRY</span>
        <span class="scan-term-tag">SYS_PROBE_V2</span>
        <span class="scan-term-state">${p}</span>
        <span class="scan-term-meta">[ ${e?d((e.ollama.engine_host&&e.ollama.engine_host!=="this host"?"ENGINE ON "+e.ollama.engine_host+" &middot; ":"LOOPBACK ENGINE &middot; ")+"NO CATALOGUE"):"AWAITING PROBE"} ]</span>
        <button class="scan-rescan" data-action="machine-check"${n.running?" disabled":""}>${n.lines.length||n.running?"RE-SCAN":"RUN SCAN"}</button>
      </div>
      ${e?`<div class="scan-chips">
        <span class="scan-chip"><em>CPU</em><b>${d(e.cpu.name)}</b><i>${e.cpu.physical_cores}P/${e.cpu.logical_cores}T${o?` &middot; ${o}`:""}</i></span>
        <span class="scan-chip"><em>RAM</em><b>${e.memory.available_gb} GB free</b><i>of ${e.memory.total_gb} GB</i></span>
        <span class="scan-chip" title="${d(e.gpu_summary.reason)}"><em>GPU</em><b${e.gpu.length?g?' class="ok"':"":' class="warn"'}>${e.gpu.length?`${d(e.gpu[0]?.name??"accelerator")} &middot; ${e.gpu_summary.max_vram_gb} GB VRAM`:"none detected"}</b><i>${e.gpu.length?`on ${m}`:`lane ${d(e.gpu_summary.lane)}`}</i></span>
        <span class="scan-chip" title="${d(e.ollama.detail)}"><em>ENGINE</em><b${e.ollama.reachable?"":' class="warn"'}>${e.ollama.reachable?"ollama reachable":"ollama unreachable"}</b><i>${e.registry_match.pulled.length}/${e.registry_match.models_approved} approved staged</i></span>
        <span class="scan-chip" title="${d(e.gpu_summary.effective?.reason??e.gpu_summary.reason)}"><em>LANE</em><b class="${e.gpu_summary.lane==="gpu"?"ok":""}">${d(e.gpu_summary.lane.toUpperCase())}</b><i>${d(e.gpu_summary.effective?.source??"local probe")}</i></span>
        <span class="scan-chip"><em>DISK</em><b>${e.disk.free_gb} GB free</b><i>of ${e.disk.total_gb} GB</i></span>
      </div>`:""}

      <div class="scan-filters">
        <label class="scan-field scan-field-search"><span class="scan-field-label">Search <em>/</em></span>
          <input id="scan-search" type="search" value="${d(C.q)}" placeholder="model or provider&hellip;" autocomplete="off" spellcheck="false"></label>
        <button class="scan-field" data-scan-filter="fit"><span class="scan-field-label">Fit <em>f</em></span><b>${C.fit==="all"?"All":Ds[C.fit]}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="staged"><span class="scan-field-label">Staged <em>a</em></span><b>${C.staged?"Staged only":"All"}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="lane"><span class="scan-field-label">Lane <em>l</em></span><b>${C.lane==="all"?"All":C.lane.toUpperCase()}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="sort"><span class="scan-field-label">Sort <em>s</em></span><b>${c.label} ${c.mark}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="pane"><span class="scan-field-label">Pane <em>p</em></span><b>${C.pane.toUpperCase()}</b><i>&#8645;</i></button>
      </div>
      <div class="scan-body">
        <div class="scan-scroll" id="scan-scroll">
          <div class="scan-count"><span>Models <b>(${t.length}/${n.rows.length})</b></span>
            <span class="scan-hidden">${a?`${a} hidden by the filter bar`:""}</span></div>

          ${t.length?`<div class="scan-table" role="table" aria-label="Every registry model, scored">
            <div class="scan-tr scan-thead" role="row">
              <span role="columnheader" aria-label="selection"></span>
              <span role="columnheader" class="scan-c-inst">Inst</span>
              <span role="columnheader" class="scan-c-model">Model</span>
              <span role="columnheader" class="scan-n scan-c-wts">Wts</span>
              <span role="columnheader" class="scan-n scan-c-score">Score</span>
              <span role="columnheader" class="scan-n scan-c-speed">Tok/s</span>
              <span role="columnheader" class="scan-c-quant">Quant</span>
              <span role="columnheader" class="scan-n scan-c-need">Need</span>
              <span role="columnheader" class="scan-n scan-c-mem">Mem&nbsp;%</span>
              <span role="columnheader" class="scan-n scan-c-ctx">Ctx</span>
              <span role="columnheader" class="scan-c-fit">Fit</span>
              <span role="columnheader" class="scan-c-use">Use&nbsp;case</span>
            </div>
            ${t.map((_)=>dl(_,u?.id??null)).join("")}
          </div>`:`<p class="scan-empty">${n.running?"reading the registry and scoring every entry&hellip;":"No registry model survived the filter bar. Clear the filters to see the rejected rows."}</p>`}
          ${s.length?`<div class="scan-count"><span>Task lanes <b>(${i}/${s.length})</b></span>
            <span class="scan-count-note">primary and fallback chosen by the server</span></div>
          <div class="scan-table scan-lane-table" role="table" aria-label="Task class routing lanes">
            <div class="scan-tr scan-thead" role="row">
              <span role="columnheader">Task class</span>
              <span role="columnheader">Primary</span>
              <span role="columnheader">Fallback</span>
              <span role="columnheader">Why this lane</span>
            </div>
            ${s.map(([_,h])=>`<div class="scan-tr scan-lane-row" role="row" data-empty="${h.primary?"0":"1"}">
              <span class="scan-c-task" role="cell">${d(_)}</span>
              <span class="scan-c-primary" role="cell">${h.primary?`<button class="scan-link" data-scan-row="${d(h.primary)}">${d(h.primary)}</button>`:'<b class="scan-none">none fits</b>'}</span>
              <span class="scan-c-fallback" role="cell">${h.fallback?d(h.fallback):"&mdash;"}</span>
              <span class="scan-c-why" role="cell" title="${d(h.why)}">${d(h.why)}</span>
            </div>`).join("")}
          </div>`:""}
        </div>
        <aside class="scan-pane">
          <div class="scan-tabs" role="tablist" aria-label="Console pane">
            <button class="scan-tab${C.pane==="fit"?" active":""}" data-scan-pane="fit"
              role="tab" aria-selected="${C.pane==="fit"}">Fit</button>
            <button class="scan-tab${C.pane==="plan"?" active":""}" data-scan-pane="plan"
              role="tab" aria-selected="${C.pane==="plan"}">Plan${n.install.length?` ${n.install.length}`:""}</button>
            <button class="scan-tab${C.pane==="notes"?" active":""}" data-scan-pane="notes"
              role="tab" aria-selected="${C.pane==="notes"}">Notes</button>
          </div>
          <div class="scan-pane-body" id="scan-pane">${cl(n)}</div>
        </aside>
      </div>
      ${n.error?`<div class="scan-error-banner"><span class="scan-error-prefix">FAULT</span> <span>${d(n.error)}</span></div>`:""}
      <div class="scan-foot">
        <span class="scan-foot-sel">${n.running?`<i class="scan-caret" aria-hidden="true"></i>${d(n.lines[n.lines.length-1]?.text??"starting the probe")}`:u?`&#9656; ${d(u.id)}`:"&#9656; nothing selected"}</span>
        <span class="scan-foot-keys"><i>/</i>search &middot; <i>f</i>fit &middot; <i>a</i>staged
          &middot; <i>l</i>lane &middot; <i>s</i>sort &middot; <i>p</i>pane
          &middot; <i>&uarr;&darr;</i>select &middot; <i>r</i>re-scan</span>
        <span class="scan-foot-state">${p.toLowerCase()} &middot; ${n.rows.length} scored</span>
      </div>
    </div>
  </div>`}function dl(n,e){let t=$a(n),s=n.id===e,i=n.missing_reason??(n.pulled?"staged on this host":"not staged");return`<div class="scan-tr${s?" picked":""}" role="row" data-scan-row="${d(n.id)}"
    data-verdict="${n.verdict}" data-staged="${n.pulled?"1":"0"}" tabindex="0" aria-selected="${s}">
    <span class="scan-c-cursor" role="cell" aria-hidden="true">${s?"&#9656;":""}</span>
    <span class="scan-c-inst" role="cell" title="${d(i)}">${n.pulled?"&#9679;":"&#9675;"}</span>
    <span class="scan-c-model" role="cell" title="${d(i)}">${d(n.id)}</span>
    <span class="scan-n scan-c-wts" role="cell">${n.vram_gb.toFixed(1)}</span>
    <span class="scan-n scan-c-score" role="cell">${Math.round(n.overall)}</span>
    <span class="scan-n scan-c-speed" role="cell">${n.speed.tok_s?n.speed.tok_s.toFixed(1):"&mdash;"}</span>
    <span class="scan-c-quant" role="cell">${d(n.quant)}</span>
    <span class="scan-n scan-c-need" role="cell">${n.memory.required_gb.toFixed(1)}</span>
    <span class="scan-n scan-c-mem" role="cell"${t!==null&&t>100?' data-over="1"':""}>${t===null?"&mdash;":`${t}%`}</span>
    <span class="scan-n scan-c-ctx" role="cell"${n.context.fits===!1?' data-tight="1"':""}
      title="${d(typeof n.context.tokens==="number"?`${n.context.tokens} tokens stated in the registry`:"context not stated in the registry")}">${ol(n.context.tokens)}</span>
    <span class="scan-c-fit" role="cell" data-verdict="${n.verdict}">${Ds[n.verdict]}</span>
    <span class="scan-c-use" role="cell" title="${d(n.capabilities.join(", ")||"no capability advertised")}">${d(n.capabilities.join("+")||"—")}</span>
  </div>`}var cl=(n)=>C.pane==="fit"?ul(n):C.pane==="plan"?pl(n):hl(n);function ul(n){let e=Sa(n);if(!e)return`<div class="scan-pane-empty">No scored model to explain. Every registry entry is
      either filtered out above or was rejected before scoring.</div>`;let t=$a(e),s=ka(e.id),i=Object.entries(n.weights).map(([a,r])=>`${d(a.slice(0,3))}&times;${r.toFixed(2)}`).join(" + ");return`<div class="scan-pane-head">
      <b>${d(e.id)}</b>
      <span class="scan-c-fit" data-verdict="${e.verdict}">${Ds[e.verdict]}</span>
    </div>
    <dl class="scan-kv">
      <dt>Provider</dt><dd>${s?d(s):"&mdash;"}</dd>
      <dt>Weights</dt><dd>${Ps(e.vram_gb)} &middot; ${d(e.quant)}</dd>
      <dt>Lane</dt><dd>${d(e.memory.lane.toUpperCase())}${t===null?"":` &middot; ${t}% of the ${Ps(wa(e))} pool`}</dd>
      <dt>Devices</dt><dd>${d(e.devices.join(", ")||"unstated")}</dd>
      <dt>Capabilities</dt><dd>${d(e.capabilities.join(", ")||"none advertised")}</dd>
      <dt>License</dt><dd>${d(e.license||"unstated")}</dd>
      <dt>Staged</dt><dd>${e.pulled?"yes":d(e.missing_reason??"no")}</dd>
    </dl>
    ${e.missing_reason?`<p class="scan-flag">${d(e.missing_reason)}</p>`:""}
    <h5 class="scan-section">Score breakdown<em>${i}</em></h5>
    <p class="scan-overall"><b>${e.overall.toFixed(1)}</b><em>/ 100</em></p>
    <div class="scan-axes">
      ${Object.entries(e.scores).map(([a,r])=>`<span class="scan-bar">
        <em>${d(a.toUpperCase())}</em>
        <i class="scan-bar-track"><i class="scan-bar-fill" data-fill="${r}"></i></i>
        <small>${r}</small></span>`).join("")}
    </div>
    <h5 class="scan-section">Derivation</h5>
    <p class="scan-basis"><b>MEMORY</b> ${d(e.memory.basis)}</p>
    <p class="scan-basis"><b>SPEED</b> ${d(e.speed.basis)}</p>
    <p class="scan-basis"><b>QUALITY</b> ${d(e.quality.basis)}</p>
    <p class="scan-basis"><b>CONTEXT</b> ${d(e.context.basis)}</p>`}function pl(n){if(!n.install.length)return`<div class="scan-pane-empty">${n.running?"Waiting for the recommendation pass to name the checkpoints to stage.":"Every model this host recommends is already staged, so there is nothing to pull."}</div>`;return`<div class="scan-pane-head"><b>Offline checkpoint staging</b>
      <span class="scan-pane-tag">${n.install.length} to pull</span></div>
    ${n.install.map((e)=>`<div class="scan-install-row">
      <code>${d(e.command)}</code>
      <span class="scan-install-size">${Ps(e.size_gb)} &middot; ${d(e.device)}</span>
      <i>${d(e.note)}</i>
    </div>`).join("")}`}function hl(n){let e=n.hardware;return`<pre class="scan-log" id="scan-log">${n.lines.map((t)=>`<span class="scan-line k-${t.kind}"><i class="scan-mark" aria-hidden="true">${ha[t.kind]}</i><span class="scan-line-text">${d(t.text)}</span></span>`).join("")}${n.running?`<span class="scan-line k-run"><i class="scan-mark" aria-hidden="true">${ha.run}</i><span class="scan-line-text"><i class="scan-caret"></i></span></span>`:""}</pre>
    ${e?`<h5 class="scan-section">Host readout</h5>
    <dl class="scan-kv">
      <dt>Host</dt><dd>${d(e.host.platform)} ${d(e.host.release)} &middot; ${d(e.host.machine)}</dd>
      <dt>CPU</dt><dd>${d(e.cpu.name)}</dd>
      <dt>Memory</dt><dd>${e.memory.available_gb} GB free of ${e.memory.total_gb} GB</dd>
      <dt>Inference host</dt><dd>${d(e.gpu_summary.physical?.inference_host??"this host")} &mdash; probe: ${d(e.gpu_summary.physical?.inference_probe??"not attempted")}</dd>
      <dt>Accelerator</dt><dd>${e.gpu.length?d(e.gpu.map((t)=>t.name).join(", ")):"none detected"} &mdash; ${d(e.gpu_summary.reason)}</dd>
      <dt>Compute lane</dt><dd>${d(e.gpu_summary.lane.toUpperCase())} &mdash; ${d(e.gpu_summary.effective?.source??"local probe")}: ${d(e.gpu_summary.effective?.reason??e.gpu_summary.reason)}</dd>
      <dt>Engine</dt><dd>${d(e.ollama.base)} &mdash; ${d(e.ollama.detail)}</dd>
      <dt>Disk</dt><dd>${e.disk.free_gb} GB free of ${e.disk.total_gb} GB</dd>
      <dt>Network</dt><dd>${d(e.network_access)}</dd>
      <dt>Probed</dt><dd>${d(e.detected_at)}</dd>
    </dl>`:""}
    ${n.limitations.length?`<h5 class="scan-section">Calibration boundaries</h5>
    <ul class="scan-limits">${n.limitations.map((t)=>`<li>${d(t)}</li>`).join("")}</ul>`:""}`}function St(n){if(n==="fit")C.fit=C.fit==="all"?"recommended":C.fit==="recommended"?"fits_with_swap":"all";else if(n==="staged")C.staged=!C.staged;else if(n==="lane")C.lane=C.lane==="all"?"gpu":C.lane==="gpu"?"cpu":"all";else if(n==="sort"){let e=Ts.indexOf(C.sort);C.sort=Ts[(e+1)%Ts.length]??"score"}else C.pane=C.pane==="fit"?"plan":C.pane==="plan"?"notes":"fit";A()}function fl(n){let e=n.dataset.scanFilter;if(e){St(e);return}let t=n.dataset.scanPane;if(t){C.pane=t,A();return}let s=n.dataset.scanRow;if(!s)return;C.sel=s,C.pane="fit",A(),ba(),Qo()}function ml(){let n=Ls(l.scan),e=new Set(n.map((i)=>i.id));for(let i of E.querySelectorAll("[data-scan-row].scan-tr"))i.hidden=!e.has(i.dataset.scanRow??"");let t=E.querySelector(".scan-count b");if(t)t.textContent=`(${n.length}/${l.scan.rows.length})`;let s=E.querySelector(".scan-hidden");if(s){let i=l.scan.rows.length-n.length;s.textContent=i?`${i} hidden by the filter bar`:""}}function gl(n){if(!l.wizard||l.wizardStep!==1||!E.querySelector(".scan-console"))return!1;if(n.target instanceof HTMLInputElement){if(n.key==="Escape")return n.target.blur(),!0;if(n.key==="Enter")return n.target.blur(),!0;return!1}if(n.ctrlKey||n.metaKey||n.altKey)return!1;let t=Array.from(E.querySelectorAll("[data-scan-row].scan-tr")),s=(i)=>{if(!t.length)return!0;let a=t.findIndex((o)=>o.dataset.scanRow===C.sel),r=Math.min(t.length-1,Math.max(0,(a<0?0:a)+i));return C.sel=t[r]?.dataset.scanRow??null,C.pane="fit",A(),ba(),!0};switch(n.key){case"/":return E.querySelector("#scan-search")?.focus(),!0;case"f":return St("fit"),!0;case"a":return St("staged"),!0;case"l":return St("lane"),!0;case"s":return St("sort"),!0;case"p":return St("pane"),!0;case"r":if(!l.scan.running)xa();return!0;case"ArrowDown":case"j":return s(1);case"ArrowUp":case"k":return s(-1);default:return!1}}function Ye(n,e){l.scan={...l.scan,lines:[...l.scan.lines,{id:++al,kind:n,text:e}].slice(-200)},A();let t=document.getElementById("scan-log");if(t)t.scrollTop=t.scrollHeight}async function xa(){l.scan={..._s(),running:!0},rl(),Es=!1,Ye("run","karkhana scan --local --explain");try{for await(let n of O.scanHardware())if(n.type==="step")Ye("step",n.label);else if(n.type==="detected"){let e=n.hardware;l.scan={...l.scan,hardware:e},Ye(e.gpu.length?"ok":"warn",e.gpu.length?`${e.gpu.length} accelerator(s) on ${e.gpu_summary.best_card_host==="inference"?"inference host":"this host"}, ${e.gpu_summary.max_vram_gb} GB VRAM, lane=${e.gpu_summary.lane}`:`no accelerator detected — lane=${e.gpu_summary.lane} (${e.gpu_summary.reason})`),Ye(e.ollama.reachable?"ok":"warn",e.ollama.reachable?`ollama reachable, ${e.registry_match.pulled.length}/${e.registry_match.models_approved} approved models present`:`ollama not reachable (${e.ollama.detail}) — weights must be staged`)}else if(n.type==="recommendation"){l.scan={...l.scan,lanes:n.lanes,rows:n.rows,weights:n.weights,limitations:n.limitations},C.pane="fit",C.sel=n.rows.find((s)=>s.verdict==="recommended")?.id??n.rows[0]?.id??null;let e=Object.keys(n.lanes).length,t=Object.values(n.lanes).filter((s)=>s.primary).length;Ye(t?"ok":"warn",`${t}/${e} lane(s) assigned${e-t?`, ${e-t} with no fitting model`:""}`)}else if(n.type==="install_plan"){if(l.scan={...l.scan,install:n.rows},n.rows.length)Ye("note",`${n.rows.length} checkpoint(s) to stage`)}else if(n.type==="done")Ye("ok","complete — every figure in this console is an estimate, not a benchmark");l.scan={...l.scan,running:!1}}catch(n){let e=n instanceof Error?n.message:String(n);Ye("bad",`scan failed: ${e}`),l.scan={...l.scan,running:!1,error:e}}A()}function _l(){let n=l.wizardStep;return`<main class="wizard-shell">
    <aside class="wizard-rail">
      <a class="brand" href="#" aria-label="KARKHANA"><span class="brand-mark">K</span><span>KARKHANA</span></a>
      <p class="eyebrow">Workstation setup</p>
      <ol>${Gt.map(([e,t],s)=>{let i=s===n?"current":s<n?"done":"",a=`<span>${String(s+1).padStart(2,"0")}</span><div><b>${e}</b><small>${t}</small></div>`;if(s===n)return`<li class="${i}" aria-current="step">${a}</li>`;return`<li class="${i}"><button type="button" class="wizard-step-link"
          data-action="wizard-goto" data-step="${s}"
          aria-label="Go to step ${s+1}: ${d(e)}">${a}</button></li>`}).join("")}</ol>
      <p class="wizard-note">Everything on these screens is read from this machine. Nothing leaves it.</p>
    </aside>
    <section class="wizard-main" id="main">
      <div class="wizard-top"><span>Step ${n+1} of ${Gt.length}</span>
        <button class="text-button" data-action="wizard-finish-later">Skip for now ${D("arrow")}</button></div>
      <div class="wizard-content anim" id="wizard-content" data-step="${n}">${vl()}</div>
      <footer class="wizard-footer">
        <button class="ghost" data-action="wizard-back" ${n===0?"disabled":""}>Back</button>
        <div><span class="save-state">All checks run locally</span>
        <button class="primary" data-action="wizard-next">${n===Gt.length-1?"Enter workstation":"Continue"} ${D("arrow")}</button></div>
      </footer>
    </section>
  </main>`}function vl(){let n=dt();if(l.wizardStep===0)return`<div class="step-intro">
    <p class="eyebrow">Operating contract</p>
    <h1>Set up the machine, not a black box.</h1>
    <p class="lede">KARKHANA inspects this host, fits a local model profile, and binds every run to a versioned role policy. Deliverables are files, answers cite their sources, and refusals are explicit.</p></div>`;if(l.wizardStep===1)return`<div class="step-intro step-wide step-tight">
    <p class="eyebrow">Check your machine</p>
    <h1>Know what this host can actually run.</h1>
    <p class="lede">The probe is local and reports its own inputs. Fit is an estimate, not a benchmark &mdash; target validation happens on the deployment machine.</p>
    <p class="inline-note">This is the gate, not a suggestion: the device and VRAM budget it measures decide which
      checkpoints the router is allowed to choose, on every request. Step 4 only confirms what is already staged.</p>
    ${l.scan.lines.length||l.scan.running?ll(l.scan):'<button class="secondary" data-action="machine-check">Run the local scan</button>'}
    </div>`;if(l.wizardStep===2)return`<div class="step-intro step-wide">
    <p class="eyebrow">Workstation role</p>
    <h1>Choose the job, not a personality.</h1>
    <p class="lede">A role is a versioned server policy: allowed tools, data scope, citation rule, refusal behaviour, and autonomy level.</p>
    <div class="role-picker">${n.map((e)=>`
      <button class="role-option ${e.id===l.personaId?"active":""}" data-persona="${d(e.id)}">
        <span class="role-avatar">${d(e.title.slice(0,2).toUpperCase())}</span>
        <div><b>${d(e.title)}</b><small>${d(e.subtitle)}</small></div>
        <em>${d(e.autonomy)}</em>
      </button>`).join("")||"<p class='inline-note'>No selectable role is assigned to this account yet.</p>"}</div></div>`;if(l.wizardStep===3)return bl();return`<div class="step-intro">
    <p class="eyebrow">Guardrails</p>
    <h1>Confirm the boundary before the first run.</h1>
    <div class="guardrail-table">
      <div><span>Cloud model fallback</span><b>FORBIDDEN</b><small>Product rule</small></div>
      <div><span>Telemetry</span><b>DISABLED</b><small>Product rule</small></div>
      <div><span>Sandbox network</span><b>NONE</b><small>Required policy</small></div>
      <div><span>Host egress enforcement</span><b>UNVERIFIED HERE</b><small>Run the drill in Govern</small></div>
      <div><span>Human sign-off</span><b>REQUIRED</b><small>All current roles are L1</small></div>
    </div>
    <label class="confirm-check"><input type="checkbox" id="wizard-confirm">
      <span>I understand this workstation reports unverified controls as unverified, and that generated documents require human review and signature.</span></label></div>`}async function fa(n){let e=Math.min(Gt.length-1,Math.max(0,n));if(e===l.wizardStep)return;if(e===1&&!l.machine)await $l();if(e===2&&!l.personaId){let t=dt()[0];if(t)l.personaId=t.id}if(e===3&&!l.registry)await wl();l.wizardStep=e,A()}function bl(){let n=l.registry?.model_advice??[],e=new Set(l.registry?.inference.models_pulled??[]),t=n.filter((o)=>o.verdict==="recommended"||o.verdict==="fits_with_swap"),s=n.filter((o)=>!t.includes(o)),i=new Map(l.scan.install.map((o)=>[o.id,o])),a=l.provision==="override"?n.map((o)=>o.id):t.map((o)=>o.id),r=(o)=>{let c=e.has(o.id),u=i.get(o.id);return`<div class="fit-row">
      <div><b>${d(o.id)}</b>
        <small>${d(o.license)} &middot; ${o.vram_gb} GB &middot; ${d(o.devices.join(" / "))}</small></div>
      <div class="fit-reason">
        <span class="fit ${o.verdict==="recommended"?"fits":o.verdict==="fits_with_swap"?"swap":"outside"}">${d(o.reason)}</span>
        <span class="stage-state ${c?"ready":"missing"}">${c?"Staged":"Not staged"}</span>
        ${!c&&u?`<code class="stage-cmd">${d(u.command)}</code>`:""}
        ${!c&&!u?'<small class="stage-hint">Run the local scan on step 2 for the staging command.</small>':""}
      </div>
    </div>`};return`<div class="step-intro step-wide">
    <p class="eyebrow">Provisioning</p>
    <h1>Confirm what this host will run.</h1>
    <p class="lede">Step 2 measured this machine and set the budget the router obeys on every request.
      This step only confirms which of the recommended checkpoints are already on disk.</p>
    ${t.length?`<div class="fit-table">
      <div class="fit-head"><span>Recommended for this host</span><span>Verdict &amp; staging</span></div>
      ${t.map(r).join("")}
    </div>`:'<p class="inline-note">Nothing is recommended yet. Run the local scan on step 2, or check the Models tab for the full pool.</p>'}
    ${s.length?`<details class="fit-more">
      <summary>${s.length} other registered checkpoint${s.length===1?"":"s"}</summary>
      <div class="fit-table">${s.map(r).join("")}</div>
    </details>`:""}
    <div class="provision-actions">
      <button class="primary" data-action="provision-accept" ${l.provision==="accepted"?'data-done="1"':""}>Accept the recommendation</button>
      <button class="secondary" data-action="provision-override" ${l.provision==="override"?'data-done="1"':""}>Use the pre-staged set instead</button>
    </div>
    <p class="inline-note" id="provision-status">${l.provision==="override"?`Recorded as an override: the router will use the staged set (${d(a.join(", "))||"nothing staged yet"}) rather than what the probe recommended. The decision is in the evidence ledger.`:l.provision==="accepted"?"Recorded: the router will use the probe's recommendation.":"Either choice is recorded in the evidence ledger. Nothing is downloaded from here &mdash; this deployment stages weights from an offline bundle on a connected staging host."}</p>
  </div>`}function yl(){E.querySelector('[data-action="wizard-back"]')?.addEventListener("click",()=>{l.wizardStep=Math.max(0,l.wizardStep-1),A()}),E.querySelector(".wizard-rail")?.addEventListener("click",(n)=>{let e=n.target?.closest('[data-action="wizard-goto"]'),t=Number(e?.dataset.step);if(!e||!Number.isInteger(t))return;n.preventDefault(),fa(t)}),E.querySelector('[data-action="wizard-next"]')?.addEventListener("click",async()=>{if(l.wizardStep===Gt.length-1){if(!E.querySelector("#wizard-confirm")?.checked){N("Confirm the guardrail acknowledgement to continue.","warn");return}try{await O.sealSetup()}catch(e){console.error("Failed to seal setup",e)}l.wizard=!1,sessionStorage.setItem(vn,"1"),A();return}await fa(l.wizardStep+1)}),E.querySelector('[data-action="wizard-finish-later"]')?.addEventListener("click",()=>{l.wizard=!1,sessionStorage.setItem(vn,"1"),A()});for(let n of["provision-accept","provision-override"])E.querySelector(`[data-action="${n}"]`)?.addEventListener("click",async()=>{let e=n==="provision-accept"?"accepted":"override",t=l.registry?.model_advice??[],s=e==="override"?t.map((i)=>i.id):t.filter((i)=>i.verdict==="recommended"||i.verdict==="fits_with_swap").map((i)=>i.id);try{await O.recordProvision(e,s),l.provision=e,N(e==="accepted"?"Recommendation accepted and recorded.":"Override recorded. The router will use the staged set.","info")}catch(i){let{message:a}=ee(i);N(`Could not record the decision: ${a}`,"warn")}A()})}async function Ta(){let n=await Promise.allSettled([O.roles("assigned"),O.registry(),O.system(),O.artifacts(),O.audit(),O.verifyAudit(),O.activity({limit:40})]),[e,t,s,i,a,r,o]=n;if(e.status==="fulfilled")l.roles=e.value.roles;if(t.status==="fulfilled")l.registry=t.value;if(s.status==="fulfilled")l.machine=s.value;if(i.status==="fulfilled")l.artifacts=i.value.artifacts;if(a.status==="fulfilled")l.audit=a.value.records;if(r.status==="fulfilled")l.auditState=r.value;if(o.status==="fulfilled")l.activity=o.value.activity;for(let u of n)if(u.status==="rejected"){let{message:p}=ee(u.reason);vs({tone:"warn",text:`Some workspace data could not be loaded: ${p}`});break}let c=dt();if(!l.personaId||!c.some((u)=>u.id===l.personaId))l.personaId=c[0]?.id;else if(ve()?.selectable===!1)l.personaId=c[0]?.id;await bn(),await Ea()}async function Is(){try{let[n,e]=await Promise.all([O.roles("assigned"),O.roles("all")]);l.roles=n.roles,l.roleDiagnostics=e.diagnostics??[],l.rolesDir="roles";let t=dt();if(!t.some((s)=>s.id===l.personaId))l.personaId=t[0]?.id;A(),N("Role folders re-scanned.")}catch(n){let{message:e}=ee(n);N(e,"bad")}}async function wl(){try{l.registry=await O.registry()}catch(n){let{message:e}=ee(n);N(`Registry unavailable: ${e}`,"warn")}}async function $l(){try{l.machine=await O.system()}catch(n){let{message:e}=ee(n);N(`Machine probe failed: ${e}`,"warn")}}async function Cs(){try{l.artifacts=(await O.artifacts()).artifacts}catch(n){let{message:e}=ee(n);N(`Artifacts unavailable: ${e}`,"warn")}}async function Ra(){try{let[n,e]=await Promise.all([O.audit(),O.verifyAudit()]);l.audit=n.records,l.auditState=e}catch(n){let{message:e}=ee(n);N(`Audit unavailable: ${e}`,"warn")}}async function Aa(n,e,t="text"){if(!l.conversationId||!e)return;try{await O.saveTurn(l.conversationId,{role:n,content:e,kind:t})}catch{}}async function kl(n){if(l.conversationId)return;try{let e=await O.newConversation({title:n.slice(0,120),persona:l.personaId??"",attachments:l.attachments});l.conversationId=e.id}catch{}}async function bn(){try{l.conversations=(await O.conversations()).conversations}catch{}}async function Ea(){try{let n=await O.outputFolders();l.outputFolders=n.folders}catch{}}async function Sl(n){try{let e=await O.conversation(n);l.replayId=e.id,l.replay={title:e.title,persona:e.persona,messages:e.messages??[]},l.sessionRun=e.run,l.sessionOpen=!0,l.tab="work",A(),B(e.run?`Opened session ${e.title}. ${e.run.event_count} recorded event(s).`:`Opened ${e.title}. No run record was stored for it.`)}catch(e){let{message:t}=ee(e);N(`Could not open that session: ${t}`,"bad")}}function xl(){l.replayId=void 0,l.replay=void 0,l.sessionRun=void 0,l.sessionOpen=!1,A(),B("Session closed.")}function Tl(){l.conversationId=void 0,l.replayId=void 0,l.replay=void 0,l.sessionRun=void 0,l.sessionOpen=!1,l.attachments=[],l.stepBudget=void 0,l.stepBudgetApplied=void 0,l.stepBudgetSource=void 0,Vt(),l.tab="work",A(),E.querySelector("#prompt")?.focus(),B("New session started.")}async function Rl(n){let e=l.conversations.find((i)=>i.id===n),t=window.prompt("Name this session.",e?.title??"");if(t===null)return;let s=t.trim();if(!s||s===e?.title)return;try{if(await O.renameConversation(n,s),l.conversations=l.conversations.map((i)=>i.id===n?{...i,title:s}:i),l.replayId===n&&l.replay)l.replay={...l.replay,title:s};N(`Renamed to "${s}".`),B(`Session renamed to ${s}.`)}catch(i){let{message:a}=ee(i);N(`Could not rename: ${a}`,"bad")}A()}async function Al(n){let e=ve();if(!e||l.running)return;l.stepBudget=El(e.loop_budget.steps),Vt(),l.running=!0,l.stepBudgetApplied=void 0,l.stepBudgetSource=void 0,await kl(n),await Aa("user",n),A(),B(`Run started on ${e.title}.`),await Pa(O.run({text:n,persona:e.id,model:l.model,attachments:l.attachments,...l.stepBudget!==void 0?{step_budget:l.stepBudget}:{}})),await bn()}function El(n){return gs(E.querySelector("#step-budget")?.value??"",n)}async function ma(n){let e=l.pendingPlan;if(!e||l.running)return;l.planNote=E.querySelector("#plan-note")?.value??"";let t=new Set(Array.from(E.querySelectorAll(".plan-step-on")).filter((a)=>!a.checked).map((a)=>a.dataset.planOn??"")),s=e.allow_step_editing?Array.from(E.querySelectorAll(".plan-step-input")).filter((a)=>!t.has(a.dataset.planStep??"")).map((a)=>a.value.trim()).filter(Boolean):void 0;if(e.allow_step_editing&&s&&!s.length){N("Untick at least one step, or deny the plan.","bad"),B("Every step was unticked, so there is nothing to run.",!0);return}l.pendingPlan=void 0,l.running=!0,l.events=[];let i=gs(E.querySelector("#plan-step-budget")?.value??"",e.budget.role_ceiling_steps??e.budget.steps);A(),B(n==="approve"?"Plan approved. Governed loop starting.":"Plan denied. Nothing was executed."),await Pa(O.decidePlan({run_id:e.run_id,decision:n,...s&&s.length?{steps:s}:{},...l.planNote?{note:l.planNote}:{},...i!==void 0?{step_budget:i}:{}}))}async function Pa(n){Rs=new AbortController;let e,t;try{for await(let s of n){if(s.type==="plan"&&s.requires_approval)l.pendingPlan={run_id:s.run_id,steps:s.steps,gate:s.gate,task_class:s.task_class,model:s.model,allow_step_editing:s.allow_step_editing,budget:s.budget,...s.preflight?{preflight:s.preflight}:{},note:s.note},l.stepBudgetApplied=s.budget.steps,l.stepBudgetSource=s.budget.step_budget_source,l.running=!1,B(s.preflight?.verdict==="blocked"?"Plan cannot run as written. Edit the steps or deny it.":"Plan ready for your decision.",!0);else{if(s.type==="router")l.router=s;if(s.type==="awaiting_approval"){l.running=!1,Wt();continue}if(s.type==="step"){let i=s.budget;if(i?.max_steps)l.stepBudgetApplied=i.max_steps;if(i?.step_budget_source)l.stepBudgetSource=i.step_budget_source}if(s.type==="final")e=String(s.answer??""),t=Boolean(s.grounded);l.events.push(s)}Wt()}}catch(s){if(s.name!=="AbortError"){let{message:i,next:a}=ee(s);l.events.push({type:"error",code:"STREAM_FAILED",error:i,next:a??void 0}),Wt(),B(`Run failed: ${i}`,!0)}}finally{if(l.running=!1,l.answer=e,l.grounded=t,Rs=void 0,Wt(),Cs(),Ra(),O.activity({limit:40}).then((s)=>{l.activity=s.activity}),e)Aa("assistant",e,"final");Pl(),B(l.pendingPlan?"Waiting for a plan decision.":"Run complete."),A()}}async function Pl(){if(!l.conversationId||!l.events.length)return;let n=l.events.find((t)=>t.type==="router"),e=l.events.find((t)=>t.type==="plan");try{await O.saveRun(l.conversationId,{run_id:l.runId??String(n?.run_id??""),persona:l.personaId??"",task_class:String(n?.task_class??e?.task_class??""),model:String(n?.model??e?.model??l.model),plan:e?.steps??(n?.plan??[]),artifacts:l.artifacts.map((t)=>t.name),output_folder:l.outputFolder,events:l.events,budget:l.pendingPlan?.budget??{},grounded:l.grounded??null})}catch{}}function Wt(){if(l.auth!=="ready"||l.wizard)return;let n=E.querySelector(".run-stage");if(!n){A();return}n.className=`run-stage ${l.events.length||l.pendingPlan?"has-events":"empty"}`,n.innerHTML=l.pendingPlan?ks(l.pendingPlan):l.events.length?Ss():"";let e=l.running?'<div class="run-progress"><i></i><span>Local agent is working</span></div>':"";n.insertAdjacentHTML("beforeend",e);let t=E.querySelector(".inspector");if(t){let i=t.contains(t.ownerDocument.activeElement)&&t.ownerDocument.activeElement?.id==="model-select";if(t.outerHTML=xs(),i)E.querySelector("#model-select")?.focus({preventScroll:!0})}Ms(Array.from(n.querySelectorAll(".timeline-item:not(.seen), .plan-card"))),n.querySelectorAll(".timeline-item").forEach((i)=>i.classList.add("seen"));let s=E.querySelector(".run-stage");if(s)s.scrollTop=s.scrollHeight}E.addEventListener("click",(n)=>{let t=n.target.closest("[data-action],[data-tab],[data-quick],[data-persona],[data-download],[data-remove-attachment],[data-goto-work],[data-auth-tab],[data-scan-filter],[data-scan-pane],[data-scan-row],[data-open-conversation],[data-delete-conversation],[data-rename-conversation]");if(!t)return;Cl(t,n)});async function Cl(n,e){let t=n.dataset.action,s=n.dataset.tab;try{if(n.dataset.scanFilter||n.dataset.scanPane||n.dataset.scanRow){fl(n);return}if(n.dataset.authTab){let i=n.dataset.authTab==="setup"?"setup":"login";l.auth=i==="setup"&&!l.setupRequired?"login":i,A();return}if(s){l.tab=s,l.mobilePanel=null,A(),E.querySelector("#main")?.focus({preventScroll:!0}),Ms(Array.from(E.querySelectorAll(".main-view .timeline-item, .main-view .machine-card, .main-view .role-card, .main-view .panel")));return}if(n.dataset.quick!==void 0){let i=n.dataset.quick,a=E.querySelector("#prompt");if(a&&i){a.value=i,l.tab="work",A();let r=E.querySelector("#prompt");if(r)r.value=i,r.focus()}return}if(n.dataset.persona){l.personaId=n.dataset.persona,A();return}if(n.dataset.download){let i=l.artifacts.find((a)=>a.artifact_id===n.dataset.download);if(i)await O.downloadArtifact(i),N(`Saved ${i.name}`);return}if(n.dataset.removeAttachment){l.attachments=l.attachments.filter((i)=>i.id!==n.dataset.removeAttachment),A();return}if(n.dataset.openConversation){await Sl(n.dataset.openConversation);return}if(n.dataset.renameConversation){await Rl(n.dataset.renameConversation);return}if(n.dataset.deleteConversation){let i=n.dataset.deleteConversation;if(l.conversations=l.conversations.filter((a)=>a.id!==i),l.replayId===i)l.replayId=void 0,l.replay=void 0,l.sessionRun=void 0,l.sessionOpen=!1;if(l.conversationId===i)l.conversationId=void 0;A();try{await O.deleteConversation(i),N("Conversation deleted.")}catch(a){let{message:r}=ee(a);N(`Could not delete: ${r}`,"bad"),await bn()}return}if(n.dataset.gotoWork!==void 0){l.tab="work",A();return}switch(t){case"plan-approve":await ma("approve");return;case"plan-deny":await ma("deny");return;case"new-folder":{let i=window.prompt(`Name the destination folder for this run's deliverables.
It is created by the server inside workspace/outputs.`);if(i===null)return;let a=i.trim();if(!a)return;l.folderBusy=!0;try{await O.createOutputFolder(a),l.outputFolder=a,await Ea(),N(`Deliverables will be written to workspace/outputs/${a}/`),B(`Destination set to ${a}.`)}catch(r){let{message:o,next:c}=ee(r);N(c?`${o} — ${c}`:o,"bad"),B(`Folder refused: ${o}`,!0)}finally{l.folderBusy=!1}A();return}case"new-conversation":Tl();return;case"close-replay":xl();return;case"refresh-conversations":await bn(),A();return;case"open-files":l.tab="files",await Cs(),A();return;case"refresh-artifacts":await Cs(),A(),N("Deliverables refreshed.");return;case"refresh-roles":await Is();return;case"open-foundry":await Ol();return;case"close-foundry":Dl();return;case"foundry-next":l.foundry.step="grants",A();return;case"foundry-back":l.foundry.step=l.foundry.step==="review"?"grants":"identity",A();return;case"foundry-compile":await Ll();return;case"foundry-install":await Il();return;case"approve-role":{let i=n.dataset.roleId;if(i)await Nl(i);return}case"machine-check":await xa();return;case"wizard-open":l.wizard=!0,l.wizardStep=0,A();return;case"drill":{vs(void 0),N("Running the fixed egress drill…"),l.drill=await O.drill(),A(),B(`Egress drill verdict: ${l.drill.verdict}.`);return}case"verify-audit":await Ra(),A(),N(l.auditState?.valid?"Chain verified.":"Verification FAILED —ƒ™ƒš¢ƒ¢ƒ¢¢š¬¡ƒš¬ƒ¢ƒ¢¢¬¡¬ƒš see the ledger.",l.auditState?.valid?"info":"bad");return;case"checkpoint":l.checkpoint=await O.checkpoint(),A(),N("Server checkpoint recorded.");return;case"toggle-explorer":l.mobilePanel=l.mobilePanel==="explorer"?null:"explorer",A();return;case"toggle-rail-context":l.railContext=!l.railContext,sessionStorage.setItem("karkhana_rail_l",l.railContext?"1":"0"),A();return;case"toggle-rail-inspector":l.railInspector=!l.railInspector,sessionStorage.setItem("karkhana_rail_r",l.railInspector?"1":"0"),A();return;case"close-panels":l.mobilePanel=null,A();return;case"profile-menu":{if(window.confirm(`Signed in as ${l.user?.display_name??"operator"}.

OK: sign out of this workstation.
Cancel: stay signed in.`)){try{await O.logout()}catch{}hn(),l.user=void 0,l.auth="login",l.personaId=void 0,Vt(),A(),B("Signed out.")}return}default:if(e)return}}catch(i){let{message:a,next:r}=ee(i);N(r?`${a} — ${r}`:a,"bad"),B(`Action failed: ${a}`,!0)}}E.addEventListener("change",(n)=>{let e=n.target;if(e.id==="persona-select"){l.personaId=e.value||void 0,A();return}if(e.id==="model-select"){l.model=e.value,A();return}if(e.id==="folder-select"&&e instanceof HTMLSelectElement){l.outputFolder=e.value,A();return}if(e.matches("[data-toggle]")&&e instanceof HTMLInputElement){let t=e.dataset.toggle;l[t]=e.checked,Wt();return}if(e.id==="file-input"&&e instanceof HTMLInputElement&&e.files)Ml(Array.from(e.files)),e.value="";if(e.matches("[data-grant]")&&e instanceof HTMLInputElement){let t=e.dataset.grant,s=t==="tool"?l.foundry.form.tools_allowed:l.foundry.form.reads;l.foundry.form[t==="tool"?"tools_allowed":"reads"]=e.checked?[...s,e.value]:s.filter((i)=>i!==e.value);return}if(e.matches("#fr-persona, #fr-role_id, #fr-title, #fr-owner, #fr-description")&&e instanceof HTMLTextAreaElement){Ca();return}if(e instanceof HTMLInputElement&&e.id==="wizard-confirm"){let t=E.querySelector('[data-action="wizard-next"]');if(t)t.disabled=!e.checked}});E.addEventListener("submit",(n)=>{let e=n.target;if(e.id==="auth-form"){n.preventDefault(),il(e);return}if(e.id==="composer"){n.preventDefault();let s=e.querySelector("#prompt")?.value.trim();if(s)Al(s)}});E.addEventListener("input",(n)=>{let e=n.target;if(e.id==="scan-search"){C.q=e.value,ml();return}if(e.id==="history-search"){l.historyQuery=e.value;let t=E.querySelector(".history-body");if(t)t.innerHTML=$s()}});E.addEventListener("keydown",(n)=>{if(gl(n)){n.preventDefault();return}if((n.ctrlKey||n.metaKey)&&n.key==="Enter"){let e=E.querySelector("#composer");if(e&&!e.querySelector("button.primary")?.disabled)n.preventDefault(),e.requestSubmit()}});async function Ml(n){for(let e of n)try{N(`Staging ${e.name}…`);let t=await O.upload(e);l.attachments.push(t),B(`Staged ${t.name}.`)}catch(t){let{message:s,next:i}=ee(t);N(i?`${s} — ${i}`:s,"bad")}A()}Vi(()=>{if(l.auth!=="ready")return;hn(),l.auth="login",l.user=void 0,Vt(),A(),N("Your session ended. Sign in again to continue.","warn"),B("Session expired. Sign in again.",!0)});window.addEventListener("beforeunload",()=>Rs?.abort());(async function(){A();try{let e=await O.authStatus();if(l.setupRequired=e.setup_required===!0,l.setupRequired)l.auth="setup";else if(e.authenticated&&e.user){let{csrf_token:t,...s}=e.user;if(l.user=t?{...s,csrf_token:t}:s,t)sessionStorage.setItem("karkhana_csrf",t);l.auth="ready",l.wizard=sessionStorage.getItem(vn)!=="1",await Ta()}else l.auth="login"}catch(e){let{message:t}=ee(e);l.loadError=`The local API is not reachable (${t}). Start the orchestrator and reload.`,l.auth="login"}A()})();async function Ol(){l.foundry={...l.foundry,open:!0,error:void 0,busy:!0},A();try{let n=await O.foundryCatalogue();l.foundry={...l.foundry,catalogue:n,busy:!1,step:"identity"}}catch(n){let{message:e}=ee(n);l.foundry={...l.foundry,busy:!1,error:e.includes("administrator")||e.includes("admin")?"Compiling a role grants an agent tool and filesystem permissions, so it is restricted to the appliance administrator.":e}}A()}function Dl(){l.foundry={...l.foundry,open:!1},A()}function Ca(){let n=l.foundry.form,e=(t)=>E.querySelector(`#fr-${t}`)?.value.trim()??"";n.role_id=e("role_id"),n.title=e("title"),n.subtitle=e("subtitle"),n.owner=e("owner"),n.persona=e("persona"),n.description=e("description"),n.citations=e("citations")||"required",n.refusal_policy=e("refusal")||"strict"}async function Ll(){Ca(),l.foundry={...l.foundry,busy:!0},A();try{let n=await O.draftRole(l.foundry.form);l.foundry={...l.foundry,compiled:n,step:"review",busy:!1},B("Draft compiled. Review the generated YAML.")}catch(n){let{message:e,next:t}=ee(n);l.foundry={...l.foundry,busy:!1},N(t?`${e} - ${t}`:e,"bad"),B(`Compilation refused: ${e}`,!0)}A()}async function Il(){l.foundry={...l.foundry,busy:!0},A();try{let n=await O.installRole(l.foundry.form);l.foundry={...l.foundry,installed:n.installed,step:"done",busy:!1},await Is(),B(`${n.installed.role_id} installed as a draft. It is not runnable until approved.`),N("Installed as a draft. Approve it to grant authority.")}catch(n){let{message:e,next:t}=ee(n);l.foundry={...l.foundry,busy:!1},N(t?`${e} - ${t}`:e,"bad")}A()}async function Nl(n){l.foundry={...l.foundry,busy:!0},A();try{let{approved:e}=await O.approveRole(n);l.foundry={...l.foundry,installed:e,busy:!1},await Is(),B(`${n} approved and now selectable.`),N(`${n} is approved and selectable.`)}catch(e){let{message:t,next:s}=ee(e);l.foundry={...l.foundry,busy:!1},N(s?`${t} - ${s}`:t,"bad")}A()}

//# debugId=DCAA5F262149E50064756E2164756E21
//# sourceMappingURL=app.js.map
