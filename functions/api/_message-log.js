export async function ensureMessageLog(env){
 if(!env.DB)throw new Error("Message log database is not connected.");
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS bot_message_logs (message_id TEXT PRIMARY KEY, bot TEXT NOT NULL, guild_id TEXT, guild_name TEXT, channel_id TEXT, channel_name TEXT, author_id TEXT, author_username TEXT, message_content TEXT, embeds_json TEXT, source TEXT, created_at TEXT NOT NULL)").run();
}
export async function recordMessage(env,entry){
 if(!env.DB)return;
 try{
  await ensureMessageLog(env);
  await env.DB.prepare("INSERT OR REPLACE INTO bot_message_logs (message_id,bot,guild_id,guild_name,channel_id,channel_name,author_id,author_username,message_content,embeds_json,source,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
   .bind(String(entry.message_id),entry.bot,entry.guild_id||null,entry.guild_name||null,entry.channel_id||null,entry.channel_name||null,entry.author_id||null,entry.author_username||entry.bot,entry.message_content||"",JSON.stringify(entry.embeds||[]),entry.source||"bot",entry.created_at||new Date().toISOString()).run();
 }catch(error){console.error("Message log write failed:",error?.message||error)}
}