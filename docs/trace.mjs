import {money} from './engine.mjs'
export const portal='https://plan.lsgkerala.gov.in/formulation/Public.aspx'
export const label=(x,t)=>x.comparison==='Exact title'?t('Exact title','അതേ പേര്'):x.comparison==='Related'?t('Related only','സാമ്യം മാത്രം'):t('No clear match','വ്യക്തമായ പൊരുത്തമില്ല')
export function lines(x,t){
 return [x.title,'2025–26 · '+money(x.outlay_INR)+t(' planned · ₹0 spent',' അടങ്കൽ · ₹0 ചെലവ്'),
 ...x.matches.map(m=>'2026–27 #'+m.project+' · '+(m.title===x.title?'':m.title+' · ')+money(m.outlay_INR)+t(' planned · ',' അടങ്കൽ · ')+money(m.spent_INR)+t(' spent · p. ',' ചെലവ് · പേജ് ')+m.page),
 t(x.note,x.note_ml)].filter(Boolean)
}
export const totals=(x,t)=>money(x.outlay_INR)+t(' planned · ',' അടങ്കൽ · ')+money(x.spent_INR)+t(' spent',' ചെലവ്')
