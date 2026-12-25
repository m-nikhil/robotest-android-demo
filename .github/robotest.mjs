import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {stat,appendFile} from 'node:fs/promises';
import {basename,extname} from 'node:path';

const env=process.env;
const origin=new URL(env.MOBILE_QA_ENDPOINT).origin;
const platform=env.MOBILE_QA_PLATFORM, file=env.MOBILE_QA_BUILD_PATH;
if(!origin.startsWith('https:')||!(env.GITHUB_EVENT_NAME==='push'&&env.GITHUB_REF?.startsWith('refs/heads/')||env.ROBOTEST_APP&&env.GITHUB_EVENT_NAME==='pull_request')||
   !/^[0-9a-f]{40}$/.test(env.GITHUB_SHA)||!['android','ios'].includes(platform)||
   extname(file)!==(platform==='android'?'.apk':'.ipa'))throw Error('Expected a configured branch event and a signed app build.');
const endpoint=origin+'/builds/ci';
async function submit(fields){
  const body=JSON.stringify({project:env.MOBILE_QA_PROJECT,platform,app:env.ROBOTEST_APP||undefined,head:env.ROBOTEST_HEAD||undefined,...fields});
  const issuer=new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  issuer.searchParams.set('audience',endpoint+'/'+createHash('sha256').update(body).digest('hex'));
  const grant=await fetch(issuer,{headers:{authorization:'Bearer '+env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!grant.ok)throw Error('GitHub identity unavailable');
  const result=await fetch(endpoint,{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(45000),
    headers:{authorization:'Bearer '+(await grant.json()).value,'content-type':'application/json'}});
  if(!result.ok)throw Error('Robotest build submission failed ('+result.status+')');
  return result.json();
}
const wait=Number(env.MOBILE_QA_WAIT_MINUTES??7);
if(!Number.isInteger(wait)||wait<0||wait>120)throw Error('wait-minutes must be between 0 and 120.');
const meta=await stat(file);
if(!meta.isFile()||meta.size<1||meta.size>1024**3)throw Error('Choose a build up to 1 GiB.');
const hash=createHash('sha256');
for await(const chunk of createReadStream(file))hash.update(chunk);
const upload=await submit({filename:basename(file),bytes:meta.size,sha256:hash.digest('base64'),pull:Number(env.ROBOTEST_MERGED_PR)||undefined});
if(!upload.complete){
  if(new URL(upload.url).protocol!=='https:')throw Error('HTTPS upload required.');
  const stored=await fetch(upload.url,{method:'PUT',headers:{...upload.headers,'content-length':String(meta.size)},
    body:createReadStream(file),duplex:'half',redirect:'error',signal:AbortSignal.timeout(720000)});
  if(!stored.ok&&stored.status!==412)throw Error('Upload failed ('+stored.status+')');
  const result=await submit({id:upload.id});
  if(result.run){
    await appendFile(env.GITHUB_OUTPUT,'run-id='+result.run+'\nrun-url='+result.url+'\n');
    await appendFile(env.GITHUB_STEP_SUMMARY,'[View Robotest run]('+result.url+')\n');
    const deadline=Date.now()+wait*60000;
    let state;
    do{
      state=await submit({id:upload.id,poll:result.run});
      if(!wait||!['queued','running'].includes(state.status))break;
      if(Date.now()>=deadline){state={status:'timeout'};break}
      await new Promise(resolve=>setTimeout(resolve,Math.min(10000,deadline-Date.now())));
    }while(true);
    const link=Number.isInteger(state.step)?result.url+'#step-'+state.step:result.url;
    await appendFile(env.GITHUB_OUTPUT,'run-status='+state.status+'\n');
    await appendFile(env.GITHUB_STEP_SUMMARY,'Robotest **'+state.status+'** · [Evidence]('+link+') · [Selection and suggested tests]('+result.url+'/trigger)\n');
    if(state.status!=='passed'&&(wait||!['queued','running'].includes(state.status)))
      throw Error('Robotest '+state.status+' · '+link);
  }else if(env.GITHUB_EVENT_NAME==='pull_request'){
    throw Error('Robotest did not return a PR run.');
  }
}
await appendFile(env.GITHUB_OUTPUT,'build-id='+upload.id+'\n');
await appendFile(env.GITHUB_STEP_SUMMARY,'Robotest build `'+upload.id+'` · `'+env.GITHUB_SHA+'`\n');
