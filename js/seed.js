import {get,put,make} from './store.js';

// As ferramentas herdadas usam cid para a área comum da Guilda.
export const GUILD_ID='gent';
export async function seed(){
 if(get(GUILD_ID))return;
 await put(make('campaign',{
  id:GUILD_ID,name:'GENT',description:'Guilda de Exploração da Nova Terra',radius:3
 }));
}
