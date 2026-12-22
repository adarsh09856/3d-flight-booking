import airports from './airports.json' with {type:'json'}
export {airports}
export const letters='ABCDEF'
export const seats=Array.from({length:90},(_,i)=>String(4+Math.floor(i/6))+letters[i%6])
export const fmt=n=>'₹'+n.toLocaleString('en-IN')
export const dateOnly=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const dates=n=>{const d=new Date();d.setDate(d.getDate()+n);return dateOnly(d)}
export const day=x=>new Date(x+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
export const flights=['06:40','12:15','19:35']
export const bags=[['Cabin bag · 7 kg',0],['Checked bag · 15 kg',950],['Checked bag · 25 kg',1650]]
export const meals=[['No meal',0],['Vegetarian bowl',360],['Chicken wrap',420],['Fruit & yoghurt',290]]
export const code=s=>[s.from,s.to,s.date,s.flight].join('-')
export function taken(s){
 const seed=Array.from(code(s)).reduce((n,c)=>n+c.charCodeAt(0),0)
 return seats.filter((id,i)=>!['12A','12B','12C','12D','12E','12F','11F','10A','14A','15F'].includes(id)&&(seed+i*31+Math.floor(i/7)*13)%23<4)
}
export function quote(s){
 const rad=Math.PI/180,[,,x,y]=airports[s.from],[,,u,v]=airports[s.to]
 const km=6371*Math.acos(Math.min(1,Math.sin(x*rad)*Math.sin(u*rad)+Math.cos(x*rad)*Math.cos(u*rad)*Math.cos((y-v)*rad)))
 const minutes=30+5*Math.round(km/65)
 const base=Math.round((1870+km*2.07+[0,720,420][s.flight])*(s.premium?1.72:1))
 const fare=base*s.count,extras=(bags[s.bag][1]+meals[s.meal][1])*s.count,tax=Math.round(fare*.05)
 return {base,fare,extras,tax,total:fare+extras,grand:fare+extras+tax,km:Math.round(km),duration:Math.floor(minutes/60)+'h '+minutes%60+'m'}
}
export function validate(s){
 if(!airports[s.from]||!airports[s.to]||s.from===s.to||!/^\d{4}-\d{2}-\d{2}$/.test(s.date)||s.date<dates(1)||s.date>dates(365)||dateOnly(new Date(s.date+'T12:00:00'))!==s.date)throw Error('Choose a valid route and future date.')
 if(![1,2,3,4].includes(s.count)||![0,1,2].includes(s.flight)||![0,1,2].includes(s.bag)||![0,1,2,3].includes(s.meal)||typeof s.premium!=='boolean')throw Error('Review your flight options.')
 if(!Array.isArray(s.ids)||s.ids.length!==s.count||new Set(s.ids).size!==s.count||s.ids.some(x=>!seats.includes(x)||taken(s).includes(x)))throw Error('Choose an available seat for each passenger.')
 if(!Array.isArray(s.names)||s.names.length!==s.count||s.names.some(x=>typeof x!=='string'||x.trim().length<2||x.length>60)||typeof s.email!=='string'||!/^\S+@\S+\.\S+$/.test(s.email)||s.email.length>120)throw Error('Review your passenger details.')
 return {from:s.from,to:s.to,date:s.date,count:s.count,flight:s.flight,premium:s.premium,bag:s.bag,meal:s.meal,names:s.names,ids:s.ids,email:s.email,amount:quote(s).grand}
}
