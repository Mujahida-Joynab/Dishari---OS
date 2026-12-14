const icons={
 student:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',
 teacher:'M3 3h18v13H3z M12 16v5M7 21h10M7 8h10M7 12h5',
 parent:'M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6z',
 employer:'M3 7h18v14H3z M8 7V4h8v3M3 11q9 5 18 0M12 13v3',
 admin:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5z M8 12l3 3 5-6'
}
const icon=r=>`<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="${icons[r]}"/></svg>`
export const roleName=(r,L)=>({
 student:L('শিক্ষার্থী','Student'),teacher:L('শিক্ষক','Teacher'),parent:L('অভিভাবক','Parent'),employer:L('নিয়োগকর্তা','Employer'),admin:L('প্রশাসক','Admin')
})[r]
export function access(area,mode,L,state,E){
 const name=r=>roleName(r,L)
 const hints={
 student:L('পাঠ পড়ো, প্রশ্ন করো আর শিক্ষকের কাজ জমা দাও।','Study, ask the AI tutor and hand in assignments.'),
 teacher:L('প্রশ্ন তৈরি করুন, উত্তর দেখুন ও মতামত দিন।','Create lessons, review work and send feedback.'),
 parent:L('শিক্ষার্থীর দেওয়া চাবি দিয়ে সাপ্তাহিক অগ্রগতি দেখুন।','Use a family key to see weekly progress.'),
 employer:L('যাচাই করা কাজ খুঁজুন ও যোগাযোগের অনুমতি চান।','Find verified work and request contact.'),
 admin:L('শিক্ষক ও নিয়োগকর্তার অ্যাকাউন্ট অনুমোদন করুন।','Review teacher and employer accounts.')
 }
 const roles=Object.keys(icons)
 const saved=localStorage.getItem('dishari.lastRole')
 const current=roles.includes(area)?area:roles.includes(saved)?saved:'student'
 const login=mode==='login'||mode==='register'
 if(state)return `<article class="signin"><small>${L('বর্তমান অ্যাকাউন্ট','Current account')}</small><h1>${name(state.user.role)} · ${E(state.user.name)}</h1>
 <a class="primary" href="#desk">${L('ড্যাশবোর্ডে ফিরুন','Resume dashboard')} →</a><p>${L('অ্যাকাউন্ট বদলাতে আগে সাইন আউট করুন।','Sign out first to switch accounts.')}</p></article>`
 const reg=mode==='register'&&!['admin','parent'].includes(current)
 return `<div class="gateway"><nav aria-label="${L('প্রবেশ','Access')}"><a href="#login" aria-current="${login?'false':'page'}">${L('ভূমিকা বাছুন','Choose role')}</a><a href="#${current}/login" aria-current="${login?'page':'false'}">${L('সাইন ইন','Sign in')}</a></nav>
 ${!login?`<h1>${L('কীভাবে দিশারী ব্যবহার করবেন?','How will you use Dishari?')}</h1>
 <section class="gate-grid">${roles.map(r=>`<a href="#${r}/login" class="gate ${r}">${icon(r)}<div><strong>${name(r)}</strong><span>${hints[r]}</span></div><b aria-hidden="true">→</b></a>`).join('')}</section>
 <a href="/lessons">${L('সাইন ইন ছাড়াই পাঠ পড়ুন','Read lessons without signing in')} →</a>`:
 `<form data-act="${reg?'register':'login'}" class="signin">
 <h1>${icon(current)} ${reg?L('অ্যাকাউন্ট খুলুন','Create account'):name(current)}</h1><p>${hints[current]}</p>
 <label>${L('ভূমিকা','Role')}<select name="role" id="chooseRole">${roles.filter(r=>!reg||!['admin','parent'].includes(r)).map(r=>`<option value="${r}" ${r===current?'selected':''}>${name(r)}</option>`).join('')}</select></label>
 ${reg?`<label>${L('ডাকনাম','Display alias')}<input name="name" required maxlength="40" autocomplete="nickname"></label>${current!=='student'?L('প্রশাসকের অনুমোদনের পর কাজ শুরু করতে পারবেন।','An administrator must approve this account first.'):''}`:
 `<label for="signkey">${current==='parent'?L('অভিভাবকের চাবি','Family key'):L('গোপন চাবি','Private key')}</label>
 <div class="secret"><input id="signkey" name="key" type="password" autocomplete="current-password" spellcheck="false" autocapitalize="none" maxlength="40" required><button type="button" data-op="reveal" aria-pressed="false">${L('দেখুন','Show')}</button></div>
 <label class="remember"><input type="checkbox" name="remember" ${saved===current?'checked':''}> ${L('এই ডিভাইসে শুধু ভূমিকা মনে রাখুন','Remember only my role on this device')}</label>`}
 <button class="primary">${reg?L('অ্যাকাউন্ট খুলুন','Create account'):L('প্রবেশ করুন','Sign in')} →</button>
 ${['admin','parent'].includes(current)?'':`<a href="#${current}/${reg?'login':'register'}">${reg?L('আগেই অ্যাকাউন্ট খুলেছেন? সাইন ইন করুন','Already registered? Sign in'):L('নতুন? অ্যাকাউন্ট খুলুন','New here? Create an account')}</a>`}
 ${reg?'':`<details><summary>${L('চাবি কোথায় পাব?','Where is my key?')}</summary>${current==='parent'?L('শিক্ষার্থীর অ্যাকাউন্ট থেকে আমার অর্জন → অভিভাবকের রিপোর্ট → চাবি তৈরি করো। শিক্ষার্থীর নিজের চাবি নেবেন না।','Ask the student to open My progress → Family report → Create key. Never use their personal key.'):L('অ্যাকাউন্ট খোলার সময় পাওয়া ৩২ অক্ষরের চাবিটি ব্যবহার করুন। সঠিক ভূমিকা বেছে নিন। হারানো চাবি এখানে পুনরুদ্ধার করা যায় না।','Use the 32-character key saved at registration. Choose the matching role. Lost keys cannot be recovered here.')}</details>`}
 </form>`}</div>`
}
export function family(s,L,E){
 const names={cell:L('জীবকোষ','Cells'),wax:L('পদার্থ','Matter'),loop:'Python',clinic:L('ক্লিনিকের তথ্য','Clinic records'),water:L('নদীর পানি','River data'),vector:L('মাঠ জরিপ','Field survey')}
 return `<article class="familyReport"><small>${L('অভিভাবকের রিপোর্ট · গত ৭ দিন','Family report · Last 7 days')}</small><h1>${E(s.user.name)}</h1><div class="gate-grid">${Object.entries({submitted:L('জমা দেওয়া উত্তর','Submitted'),passed:L('গৃহীত','Accepted'),revise:L('সংশোধন প্রয়োজন','Needs revision'),solved:L('সফল অনুশীলন','Exercises solved')}).map(([k,label])=>`<div class="gate"><strong>${s.summary[k].toLocaleString(L('bn','en'))}</strong>${label}</div>`).join('')}</div>
 <p>${s.lessons.map(x=>names[x.lesson]).join(' · ')}</p><p>${s.summary.revise?L('শিক্ষকের মতামত দেখে সংশোধন করতে উৎসাহ দিন।','Encourage a revision using the teacher’s feedback.'):L('আজ কী শিখেছে, নিজের ভাষায় বলতে বলুন।','Ask the learner to explain a lesson in their own words.')}</p>
 <small>${L('চাবির মেয়াদ','Key expires')} · ${new Date(s.expires*1000).toLocaleString(L('bn-BD','en-GB'))}</small><br>
 <button data-op="refresh">${L('আপডেট','Refresh')}</button><button data-op="report">${L('প্রিন্ট','Print')}</button></article>`
}
