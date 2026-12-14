const icons={
 inbox:'M3 14l3-10h12l3 10v6H3z M3 14h5l2 3h4l2-3h5',
 tasks:'M5 4h14v17H5z M9 2h6v4H9z M9 11h6M9 15h4',
 history:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m0 4 3 3 5-6',
 pen:'M4 16 16 4l4 4L8 20H4z M13 7l4 4',
 spark:'M10 4Q10 12 2 12Q10 12 10 20Q10 12 18 12Q10 12 10 4 M19 2v6M16 5h6',
 refresh:'M21 4v6h-6M3 20v-6h6M4 9a8 8 0 0 1 15-3l2 4M3 14l2 4a8 8 0 0 0 15-3'
}
const icon=k=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
export function teacher(s,L,E,notice){
 const {items,user,counts,view,page,more}=s
 const num=n=>new Intl.NumberFormat(L('bn','en')).format(n)
 const date=n=>new Date(n*1000).toLocaleDateString(L('bn-BD','en-GB'),{day:'numeric',month:'short',year:'numeric'})
 const labels={inbox:L('অপেক্ষায়','Pending'),tasks:L('আমার কাজ','Assignments'),history:L('দেখেছি','Reviewed')}
 const total={inbox:counts.pending,tasks:counts.active,history:counts.reviewed}
 const noticeBox=notice?'<div role="status" class="sent">'+E(notice)+'</div>':''
 function entry(x){
  if(view==='tasks')return `<article><div class="split"><small>${E(x.subject)} · ${date(x.created)}</small><b class="tag">${x.open?L('চলছে','Open'):L('বন্ধ','Closed')}</b></div>
   <h3>${E(x.title)}</h3><p class="words">${E(x.prompt)}</p><p>${L('মোট জমা','Submissions')} · ${num(x.total)}</p>
   <div class="share"><code>${x.code}</code><button data-teach="copy" data-code="${x.code}">${L('কপি','Copy code')}</button>
   <button data-teach="toggle" data-code="${x.code}" data-open="${x.open}">${x.open?L('জমা বন্ধ','Close'):L('আবার খুলুন','Reopen')}</button></div>
   ${x.total?`<details class="fold"><summary>${L('আবার অনুশীলন দিন','Send follow-up drill')}</summary><form data-act="drill"><input type="hidden" name="code" value="${x.code}"><label>${L('যারা এই কাজ জমা দিয়েছে সবাই পাবে','Everyone who submitted this task will receive it')}<textarea required maxlength="900" name="prompt"></textarea></label><button class="primary">${L('পাঠান','Send')}</button></form></details>`:''}</article>`
  const topic=x.title||({Cells:L('জীবকোষ','Cells'),Wax:L('মোমের তিন অবস্থা','States of wax')})[x.topic]||x.topic
  const question=x.prompt||(x.topic==='Cells'?L('কোষ কেন জীবদেহের মৌলিক একক?','Why is a cell the basic unit of life?'):L('মোমের তিন অবস্থা বোঝাও।','Explain the three states of wax.'))
  return `<article><div class="split"><small>${L('শিক্ষার্থী','Student')} · ${E(x.learner)} · ${date(x.created)}</small><b class="tag">${E(x.subject||L('সাধারণ অনুশীলন','Shared practice'))}</b></div>
   <h3>${E(topic)}</h3><details><summary>${L('প্রশ্ন দেখুন','View question')}</summary><p class="words">${E(question)}</p></details>
   <p class="words answer">${E(x.answer)}</p>
   ${view==='history'?`<strong>${x.passed?L('✓ গৃহীত','✓ Passed'):L('সংশোধন প্রয়োজন','Revision requested')}</strong><p class="words">${E(x.feedback)}</p>`:
   `<form data-act="review"><input type="hidden" name="id" value="${x.id}"><label>${L('আপনার মতামত','Your feedback')}<textarea required rows="2" name="feedback" maxlength="500" placeholder="${L('কোন অংশ ভালো হয়েছে, কোথায় উন্নতি দরকার?','What worked? What needs improvement?')}"></textarea></label>
   <label>${L('সংশোধনের কারণ (ঐচ্ছিক)','Revision tag (optional)')}<input name="tag" maxlength="60" placeholder="${L('যেমন, এককের ভুল','e.g. Units')}"></label><div class="decision"><select aria-label="${L('সিদ্ধান্ত','Decision')}" name="result" required><option value="">${L('সিদ্ধান্ত নিন','Choose result')}</option><option value="Revise">${L('সংশোধন চাই','Revise')}</option><option value="Pass">${L('গ্রহণ করুন','Pass')}</option></select>
   <button class="primary">${L('পাঠান','Send')}</button></div></form>`}</article>`
 }
 const empty={
 inbox:[L('সব উত্তর দেখা হয়েছে','You’re all caught up'),L('নতুন কাজ তৈরি করে কোডটি শিক্ষার্থীদের দিন। উত্তর জমা পড়লে এখানে দেখতে পাবেন।','Create an assignment and share its code. New answers will appear here.')],
 tasks:[L('প্রথম কাজটি তৈরি করুন','Create your first assignment'),L('প্রকাশের পর এখান থেকে কোড কপি করতে পারবেন।','Once published, copy the code here.')],
 history:[L('এখনও কোনো মূল্যায়ন নেই','No feedback sent yet'),L('আপনার পাঠানো মতামত ও সিদ্ধান্ত এখানে পাবেন।','Your feedback and decisions will appear here.')]
 }[view]
 return `<div class="teacher">
 <div class="welcome"><div><b>${L('শিক্ষকের ডেস্ক','Teacher workspace')}</b><h1>${L('স্বাগতম, ','Welcome, ')}${E(user.name)}</h1>
 <p>${counts.pending?num(counts.pending)+L('টি উত্তর দেখার অপেক্ষায় আছে।',' submissions waiting for review.'):L('আজ নতুন কী শেখাবেন?','What will you teach today?')}</p>
 <a href="#composer" data-teach="focus">${icon('pen')}${L('নতুন কাজ দিন','New assignment')}</a></div>
 <img src="/desk.svg" alt=""></div>
 <div class="stats">${Object.keys(labels).map(k=>`<button data-teach="${k}" aria-pressed="${view===k}">${icon(k)}<span>${k==='tasks'?L('চলমান কাজ','Open tasks'):labels[k]}</span><strong>${num(total[k])}</strong></button>`).join('')}</div>
 <details class="fold"><summary>${L('আমার দেওয়া কাজের ফলাফল','My assignment analytics')} · ${num(s.stats.learners)} ${L('জন','learners')}</summary>
 <p>${L('মোট জমা','Attempts')} ${num(s.stats.attempts)} · ${L('দেখেছি','Reviewed')} ${num(s.stats.marked)} · ${L('গৃহীত','Passed')} ${num(s.stats.passed)}</p>
 <h3>${L('আমার মূল্যায়নে ভুলের কারণ','My review tags')}</h3>${s.gaps.map(g=>`<p>${E(g.tag)} · ${num(g.total)}</p>`).join('')||L('সংশোধনের কারণ লিখলে এখানে দেখা যাবে।','Tag a revision to see patterns.')}</details>
 ${noticeBox}
 <div class="deskgrid"><div><div class="split"><h2>${({inbox:L('জমা পড়া উত্তর','Review inbox'),tasks:labels.tasks,history:L('আগের মূল্যায়ন','Review history')})[view]}</h2>
 <button data-teach="reload">${icon('refresh')}${L('আপডেট','Refresh')}</button></div>
 ${items.length?items.map(entry).join(''):`<article class="blank">${icon(view)}<h3>${empty[0]}</h3><p>${empty[1]}</p></article>`}
 <div class="split">${page?'<button data-teach="prev">← '+L('আগের','Previous')+'</button>':''}${more?'<button data-teach="next">'+L('পরের','Next')+' →</button>':''}</div>
 </div>
 <form id="composer" data-act="publish"><h2>${icon('pen')}${L('নতুন কাজ','New assignment')}</h2>
 <label>${L('বিষয়','Subject')}<input name="subject" maxlength="48" required placeholder="${L('যেমন, পদার্থবিজ্ঞান','e.g. Physics')}"></label>
 <label>${L('শিরোনাম','Title')}<input name="title" maxlength="80" required placeholder="${L('যেমন, দৈনন্দিন জীবনে টর্ক','e.g. Torque in everyday life')}"></label>
 <button type="button" data-teach="draft">${icon('spark')}${L('সৃজনশীল প্রশ্ন (১০ নম্বর)','Draft CQ (10 marks)')}</button>
 <small>${L('বিষয় ও শিরোনাম AI-তে যাবে। প্রকাশের আগে যাচাই করুন।','Subject and title go to AI. Check before publishing.')}</small>
 <button type="button" data-teach="plan">${L('৪৫ মিনিটের পাঠ পরিকল্পনা','45-minute lesson plan')}</button>
 <output aria-live="polite"></output>
 <label>${L('প্রশ্ন ও নির্দেশনা','Question and instructions')}<textarea name="prompt" maxlength="900" rows="4" required placeholder="${L('শিক্ষার্থীরা কীভাবে উত্তর দেবে?','Tell students what to do…')}"></textarea></label>
 <button type="button" data-teach="text">${L('কপি','Copy')}</button> <button type="button" data-teach="print">${L('প্রিন্ট','Print')}</button>
 <button class="primary">${L('প্রকাশ করে কোড নিন','Publish and get code')} →</button>
 <small>${L('কোড থাকলে যেকোনো শিক্ষার্থী কাজটি খুলতে পারবে। ব্যক্তিগত তথ্য দেবেন না।','Any student with the code can open it. Avoid personal details.')}</small></form></div></div>`
}
