// Merge the existing *private* notifier with the optional sign-in timer offline.
// Any other revision needs review. No credentials, account IDs or deploy calls.
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {dirname,relative,resolve,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const [input,output]=process.argv.slice(2);
if(!input || !output || process.argv.length!==4) throw Error('Expected private source and new output paths');
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
for(const name of [realpathSync(input),realpathSync(dirname(resolve(output)))]) {
  const part=relative(root,name);
  if(!isAbsolute(part) && !/^\.\.(?:[\\/]|$)/.test(part)) throw Error('Keep private files outside the website repository');
}
const original=readFileSync(input,'utf8').replaceAll('\r\n','\n');
if(createHash('sha256').update(original).digest('hex')!=='8676bc0ea98fca854d3fd0d74e4374038894f3ddb6ac4a9c5791d2bdc8a3918e')
  throw Error('Different notifier revision. Review the current notification code first.');
const helper=readFileSync(new URL('../workers/forum-moderation/send-login.mjs',import.meta.url),'utf8');
const anchor='      const outcome = await inspect(event,env);';
if(original.split(anchor).length!==2) throw Error('Unexpected scheduler');
const timer=`      if(event.cron==='* * * * *') {
        if(env.MODE!=='send' || !validTarget(env) || !env.STATE?.batch ||
          await digest(env.FORUM_TO)!==env.RECIPIENT_DIGEST) return;
        await sendLogin(env);
        return;
      }
`;
const worker=original.replace(anchor,timer+anchor).replace(
  "throw new Error('TTK notification check failed. Review the private ledger.');",
  "throw new Error(event.cron==='* * * * *'?'Sign-in check unavailable':'TTK notification check failed. Review the private ledger.');"
)+'\n'+helper;
writeFileSync(output,worker,{flag:'wx',mode:0o600});
