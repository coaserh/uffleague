// Staging parser; not yet connected to live Discord ingestion.
function parseUFFRecap(raw){
 const fields={passing:{YDS:"yds",TD:"td",INT:"int",RTG:"rtg",CMP:"cmpPct",AVG:"avg",LNG:"lng",SCKED:"sacked",SCKD:"sacked"},rushing:{ATT:"att",YDS:"yds",TD:"td",YPC:"ypc",FUM:"fum","20+":"plus20",LNG:"lng"},receiving:{TGT:"tgt",REC:"rec",YDS:"yds",TD:"td",DROP:"drop",LNG:"lng"},defense:{TAK:"tak",TKL:"tak",TFL:"tfl",SCK:"sck",SAF:"saf",SWAT:"swat",INT:"int",PBU:"pbu",PRE:"pre",TD:"td",YDA:"yda",TDA:"tda","DB RTG":"dbRtg"}};
 const required={passing:["comp","att","yds","td","int","rtg","cmpPct","avg","lng","sacked"],rushing:["att","yds","td","ypc","fum","plus20","lng"],receiving:["tgt","rec","yds","td","drop","lng"],defense:["tak","tfl","sck","saf","swat","int","pbu","pre","td","yda","tda","dbRtg"]};
 const text=String(raw||"").replace(/\[[^\]]*\]\(https?:\/\/[^)\s]+\)/g,"").replace(/<a?:\w+:\d+>/g,"").replace(/[🏈🏃🙌🛡️🏆📅]/gu,"").replace(/\*\*\s*(Passing|Rushing|Receiving|Defense)\s*\*\*/gi,"\n$1\n").replace(/\*\*([A-Za-z0-9_]+)\*\*\s*\|/g,"\n$1 |").replace(/\*\*/g,"").replace(/^#{1,6}\s+/gm,"").replace(/`/g,"");
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean), out={week:null,date:null,teams:null,score:null,potg:null,box:[{},{ }],problems:[],warnings:[]};
 const norm=x=>x.toLowerCase().replace(/[^a-z0-9]/g,"");
 let side=-1,group=null, headings=new Set(), seen=new Set(), counts=new Map(), lastTeam=null;
 for(let i=0;i<lines.length;i++){
 const line=lines[i], next=lines[i+1]||""; let m;
 if((m=line.match(/^UFF\s*\|\s*Week\s+(\d+)\s+Game Recap$/i))){out.week=+m[1];continue;}
 if(!out.score&&(m=line.match(/^(.+?)\s+(\d{1,3})\s*[—–-]\s*(\d{1,3})\s+(.+)$/))&&!line.includes("|")){out.teams=[m[1],m[4]];out.score=[+m[2],+m[3]];continue;}
 if(/^Player of the Game$/i.test(line)){out.potg=next;i++;continue;}
 if(/^Game Date$/i.test(line)){if((m=next.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))){out.date=`${m[3]}-${m[1].padStart(2,"0")}-${m[2].padStart(2,"0")}`;i++;}else out.problems.push("Missing game date");continue;}
 if(out.teams&&out.teams.some(t=>norm(t)===norm(line))){lastTeam=out.teams.findIndex(t=>norm(t)===norm(line));continue;}
 if((m=line.match(/^(\d+) players recorded$/i))&&lastTeam!==null){counts.set(lastTeam,+m[1]);continue;}
 if((m=line.match(/^(.+?)\s+Stats$/i))){side=out.teams?out.teams.findIndex(t=>norm(t)===norm(m[1])):-1;group=null;if(side<0||headings.has(side))out.problems.push("Unmatched or repeated team section: "+line);else headings.add(side);continue;}
 if(fields[line.toLowerCase()]){group=line.toLowerCase();continue;}
 if(!line.includes("|"))continue;
 if(side<0||!group){out.problems.push("Stat row outside a team and category: "+line.slice(0,80));continue;}
 const [player,...tokens]=line.split("|").map(x=>x.trim());
 if(!/^[A-Za-z0-9_]{1,40}$/.test(player)){out.problems.push("Invalid player label: "+player);continue;}
 const key=side+":"+group+":"+player.toLowerCase();if(seen.has(key)){out.problems.push("Duplicate row: "+player+" "+group);continue;}seen.add(key);
 const row={player};
 for(const token of tokens){let f,v;
 if(group==="passing"&&(m=token.match(/^(\d+)\s*\/\s*(\d+)$/))){if("comp" in row)out.problems.push("Duplicate completion field: "+player);row.comp=+m[1];row.att=+m[2];continue;}
 if((m=token.match(/^(-?\d+(?:\.\d+)?)%?\s+(.+)$/))){v=+m[1];f=fields[group][m[2].toUpperCase()];}
 else if((m=token.match(/^LNG\s+(\d+)$/i))){v=+m[1];f="lng";}
 if(!f||!Number.isFinite(v)||f in row){out.problems.push("Invalid or repeated token: "+player+" / "+token);continue;}
 if(v<0&&!["yds","avg","ypc","yda"].includes(f))out.problems.push("Negative count: "+player+" / "+token);
 row[f]=v;
 }
 const missing=required[group].filter(f=>!(f in row));if(missing.length)out.problems.push(player+" missing "+missing.join(", "));
 if(row.comp>row.att||row.rec>row.tgt)out.problems.push("Invalid attempts/targets: "+player);
 (out.box[side][group]??=[]).push(row);
 }
 if(!out.week||!out.score||!out.teams||headings.size!==2)out.problems.push("Missing week, score or team sections");
 if(!out.date||!Number.isFinite(Date.parse(out.date))||new Date(out.date).toISOString().slice(0,10)!==out.date)out.problems.push("Invalid game date");
 if(!out.potg||!/^[A-Za-z0-9_]{1,40}$/.test(out.potg))out.problems.push("Missing or invalid Player of the Game");
 out.playerCounts=out.box.map(b=>new Set(Object.values(b).flat().map(r=>r.player.toLowerCase())).size);
 out.rowCount=out.box.reduce((n,b)=>n+Object.values(b).reduce((k,r)=>k+r.length,0),0);
 for(let i=0;i<2;i++){if(!out.playerCounts[i])out.problems.push("Missing team stat rows");if(counts.has(i)&&counts.get(i)!==out.playerCounts[i])out.problems.push("Player count mismatch for "+out.teams[i]);}
 if(out.score&&out.score[0]===out.score[1])out.warnings.push("Tied score in source; final outcome requires confirmation.");
 if(out.box.some(b=>Object.values(b).flat().some(r=>/^roblox_user_\d+$/i.test(r.player))))out.warnings.push("A Roblox ID placeholder needs identity review before career stats are merged.");
 return out;
}
