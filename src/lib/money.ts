export const formatPrice=(cents:number,currency="EUR")=>new Intl.NumberFormat("ru-RU",{style:"currency",currency}).format(cents/100);
export const parsePrice=(value:string)=>Math.round(Number(value.replace(",","."))*100);
