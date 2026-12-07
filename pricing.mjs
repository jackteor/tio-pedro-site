export const RATE_KEYS = ['marble_polish','marble_grind','granite_polish','granite_grind'];
export class InputError extends Error {}
export function selection(data) {
  if (!data || typeof data !== 'object') throw new InputError('Invalid request');
  if (typeof data.area !== 'number' || !Number.isFinite(data.area) || data.area < 1 || data.area > 5000 || Math.abs(data.area*100-Math.round(data.area*100)) > .00001) throw new InputError('Area must be between 1 and 5000 m², with at most 2 decimal places');
  if (!['marble','granite'].includes(data.material) || !['polish','grind','both'].includes(data.service)) throw new InputError('Invalid material or treatment');
  return {area:data.area,material:data.material,service:data.service};
}
export function calculate(data,rates) {
  const s=selection(data);
  const rate=s.service==='both' ? rates[s.material+'_polish']+rates[s.material+'_grind'] : rates[s.material+'_'+s.service];
  if (!Number.isSafeInteger(rate) || rate <= 0) throw new Error('Invalid configured rates');
  return {...s,totalCents:Math.round(Math.round(s.area * 100) * rate / 100),currency:'EUR'};
}
export function validateRates(data) {
  if (!data || typeof data!=='object' || RATE_KEYS.some(k=>!Number.isSafeInteger(data[k]) || data[k]<1 || data[k]>100000)) throw new InputError('All four rates must be between 0.01 and 1000 EUR');
  return Object.fromEntries(RATE_KEYS.map(k=>[k,data[k]]));
}
export function leadInput(data) {
  const s=selection(data);
  const str=(key,max)=>typeof data[key]==='string'?data[key].trim().slice(0,max):'';
  const name=str('name',100),phone=str('phone',40),email=str('email',200),city=str('city',100),note=str('note',2000),key=str('key',64);
  if(name.length<2 || !/^[+\d\s().-]{6,40}$/.test(phone) || (phone.match(/\d/g)||[]).length<6 || city.length<2 || (email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || data.consent!==true || !/^[a-zA-Z0-9-]{16,64}$/.test(key) || data.website) throw new InputError('Please check your contact details and privacy consent');
  return {...s,name,phone,email,city,note,key,language:data.language==='en'?'en':'es'};
}
