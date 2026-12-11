// Stand-alone planning guides kept out of articles.js to keep that file manageable.
// Same shape as entries in articles.js, plus the 'h3' block type
// ({ type: 'h3', text }) for sub-headings inside a section.

const h3 = (text) => ({ type: 'h3', text })
const p = (text) => ({ type: 'p', text })

export const GUIDE_ARTICLES = {
  'wedding-mistakes-south-africa': {
    slug: 'wedding-mistakes-south-africa',
    category: 'Planning',
    navLabel: 'Wedding mistakes to avoid',
    title: 'Wedding Mistakes to Avoid in South Africa: 32 Warnings Before You Sign or Pay',
    metaTitle: 'Wedding Mistakes to Avoid: 32 SA Warnings & Fixes (2026)',
    metaDescription: 'The wedding mistakes South African couples make most: venue and catering traps, deposits, supplier scams, hidden costs, ANC and marriage officer rules, and fixes.',
    updated: 'December 2026',
    readTime: '22 min read',
    excerpt: 'The costly mistakes South African couples make again and again, from booking a venue before seeing the catering quote to paying a scammer who copied a real supplier, and what to do instead.',
    intro: [
      'Most wedding money is not lost in one big disaster. It leaks away through small decisions made in a hurry: a deposit paid before the contract was read, a venue booked before anyone asked about the caterer, a supplier found on Facebook who stops answering a month before the day. None of these feel like a big deal at the time, which is exactly why they keep happening.',
      'The good news is that the same mistakes come up so often that you can plan around them before they reach you. This guide pulls together every warning we give across HitchedSA and explains each one properly: why it happens, what it tends to cost in Rand, and what to do about it. It is grouped by where the problems bite, starting with the venue and ending with the day itself. Read it before you sign anything or pay anyone.',
    ],
    sections: [
      {
        heading: 'Venue and Catering Mistakes',
        blocks: [
          p('The venue is usually the biggest single cost and the first thing couples book, often within weeks of getting engaged. That combination of a large amount of money and a lot of excitement is why the most expensive mistakes start here.'),

          h3('1. Booking the venue before you know the catering cost'),
          p('This is the most common venue mistake we see, and it catches careful couples too. Venues advertise their hire fee because it is the number that looks attractive. What the advert does not say is that many venues, especially wine farms and country estates, only allow their own in-house caterer or a short list of approved caterers. The hire fee and the food are quoted separately, and the food is often the bigger number.'),
          p('Here is how it plays out. A venue charges R30,000 to hire, which sounds reasonable next to others at R60,000. But its exclusive caterer charges R950 per head. For 100 guests, that is R95,000 on catering alone, more than three times the hire fee. Add a bar package at R250 per person and the "affordable" venue is now a R150,000 commitment before you have paid for a photographer, a dress or flowers.'),
          p('The fix is simple but needs discipline. Before you sign any venue contract, ask for a full estimate for your real guest count: hire, catering per head, bar, and any compulsory extras such as service staff, furniture or a cleaning fee. Compare venues on that total, not on the hire fee. A venue with a higher hire fee that lets you bring your own caterer can easily work out cheaper overall.'),

          h3('2. Missing the guest minimum'),
          p('Many venues set a minimum number of paying guests, particularly on peak dates. On a summer Saturday at a popular Winelands estate, a minimum of 80 to 100 guests is common. The venue is protecting its income: it can only host one wedding that day, so it wants that wedding to be worth a certain amount.'),
          p('If you are planning a small wedding of 50 or 60 people, a guest minimum means you pay for 80 or 100 anyway. Couples often only notice this clause when the final invoice arrives, or when they try to reduce numbers late in the planning and find the price does not drop.'),
          p('Ask for the minimum for your exact date and day of the week, and get it in writing. Then ask whether it changes on a Friday, a Sunday or in the winter months, because it often does. If you are planning a small wedding, look for venues that do not set minimums at all, such as smaller guest farms, restaurants with private rooms or venues built for intimate weddings.'),

          h3('3. Not reading the preferred supplier list'),
          p('Beyond the caterer, some venues restrict who else you can use. You may be required to use their bar service, their DJ, their décor company or their coordinator, or you may be allowed to bring your own but pay an "outside supplier" fee for each one. These fees range from a few hundred Rand to several thousand.'),
          p('Corkage is the classic example. Bringing your own wine sounds like an easy saving, and it can be, but corkage of R50 to R150 a bottle on 60 bottles adds R3,000 to R9,000 to the bill. If the venue\'s own wine list is reasonably priced, the saving may disappear entirely.'),
          p('Ask for the venue\'s supplier policy in writing before you book. You want to know which suppliers are compulsory, which are recommended but optional, what the fee is for bringing in your own, and what the corkage charge is. If you already have a photographer, florist or DJ you love, check they are allowed before you pay a deposit.'),

          h3('4. Ignoring the music curfew'),
          p('Many venues, especially rural ones and those near residential areas, have to stop amplified music at a set time because of neighbours, municipal by-laws or their own licence conditions. Cut-off times between 23:00 and midnight are common. Some venues also set a decibel limit and have a sound meter that cuts the power if the music gets too loud.'),
          p('Couples who picture dancing until 2am are often disappointed on the night, when the DJ has to switch off and guests are asked to leave. Others pay heavy overtime rates to keep staff, bar and music running past the agreed end time.'),
          p('Ask for the music curfew, any volume limits and the overtime rate per hour, and get them in the contract. Then build your timeline backwards from the cut-off so the speeches and dinner do not eat into the dancing. If a late party matters to you, choose a venue that allows it rather than hoping for an exception on the night.'),

          h3('5. Assuming the quote includes VAT and service'),
          p('Not all quotes are equal. Some suppliers quote VAT-inclusive prices, some quote excluding VAT, and some add a service charge on top of that. VAT in South Africa is 15%, and a service charge of 10% is common for catering and bar staff. Together they add about a quarter to the bill.'),
          p('On a R150,000 venue and catering quote, that is roughly R37,500 that was never in your budget. Because the difference only shows up on the final invoice, couples often find out when the money is already committed.'),
          p('Ask every supplier the same question: is this price VAT-inclusive, and are there any service, staff, cleaning, breakage or admin charges on top? Write the all-in figure into your budget, not the headline price. When you compare two quotes, make sure you are comparing like with like.'),

          h3('6. Viewing the venue at the wrong time'),
          p('Venue viewings usually happen on a weekday morning, when the coordinator is available and the venue is quiet. Your wedding will probably happen on a Saturday afternoon and evening. The two can feel like different places.'),
          p('In the Cape, the south-easter can make an exposed lawn ceremony uncomfortable on summer afternoons. On the Highveld, late-afternoon storms are common in summer. A courtyard that is sunny at 10am may be in full shade by your 16:00 ceremony, and a beautiful garden can be hard to walk through in the dark if the paths are not lit. Parking, toilets and the walk between the ceremony and reception spots all matter more on the day than on a quiet viewing.'),
          p('Try to visit at the time of day your ceremony will take place, ideally in the same season. Ask to see the wet-weather option, not just hear about it. Walk the route your guests will take, and ask where the generator or inverter is and what it can run.'),
        ],
      },
      {
        heading: 'Contract and Deposit Mistakes',
        blocks: [
          p('Most wedding suppliers ask for a deposit to secure your date, and that is fair: they turn away other bookings for you. The problems start when the deposit is paid before anyone has read what it commits you to.'),

          h3('7. Paying a deposit before reading the contract'),
          p('South African venues usually ask for a holding deposit of 30 to 50% of the venue fee, and photographers, caterers and décor companies commonly ask for 30 to 50% of their quote. These deposits are often described as non-refundable. Once you have paid, the supplier has your money and your date, and you have lost most of your bargaining power on every clause you did not read.'),
          p('A wedding contract covers a lot more than the date and the price. It sets out the payment schedule, what happens if you cancel or postpone, what happens if the supplier cancels, who pays for damage, what is included and what is not, and how disputes are handled. These are the clauses that matter most when something goes wrong.'),
          p('Read the full contract before you pay anything, and ask questions about anything that is unclear. It is also worth knowing that the Consumer Protection Act generally allows a consumer to cancel an advance booking subject to a reasonable cancellation charge, so a supplier cannot simply keep any amount it likes. If a clause looks unfair, raise it before you sign rather than after.'),

          h3('8. No postponement clause'),
          p('Life does not always cooperate with wedding dates. Illness, a death in the family, a job move, a flood or a family crisis can all force a change. Many couples only think about postponement when they need it, and then discover their contract only talks about cancellation.'),
          p('Without a clear postponement clause, moving your date can be treated as a cancellation. That can mean losing your full deposit and paying a new one for the new date, sometimes at a higher rate because prices have gone up in the meantime.'),
          p('Ask each supplier whether your deposit can move to a new date, how much notice they need, whether there is a fee, and what happens if they are not available on the new date. Get the answer written into the contract, not just a friendly reply on WhatsApp.'),

          h3('9. Trusting verbal promises'),
          p('During planning you will have many conversations with suppliers, and most will be friendly and helpful. "Of course you can use the lawn for the ceremony." "We can probably stay open a little later." "Don\'t worry about the extra table." These promises feel solid at the time.'),
          p('The problem is that coordinators change jobs, venues change owners and memories fade. If the person who made the promise is not there on your wedding day, or remembers it differently, you have nothing to point to. The contract is what counts.'),
          p('Get into the habit of following up every meeting or phone call with a short email: "Thanks for today. Just confirming that we agreed the following..." Ask the supplier to reply to confirm. It takes two minutes and gives you a written record of everything that was agreed.'),

          h3('10. Not knowing what happens if the supplier cancels'),
          p('Most contracts spell out in detail what you owe if you cancel. Far fewer say what happens if the supplier cancels on you. Small wedding businesses are often run by one or two people. Photographers get sick, caterers lose staff, and some businesses close altogether.'),
          p('If your photographer is in hospital on your wedding day, you need to know whether they will send a replacement of similar quality or refund you, and how quickly. If a supplier goes out of business, a deposit paid to them may be very hard to recover.'),
          p('Ask each supplier directly: what happens if you cannot make it? A good supplier will have an answer, usually a network of colleagues they trust and a clear refund policy. If the answer is vague, ask for it to be added to the contract.'),

          h3('11. Losing track of payment dates'),
          p('Deposits are spread out over many months, but final balances tend to bunch together. Most suppliers want the balance paid somewhere between two and eight weeks before the wedding, which means several large payments fall due at the same time, right when you are busiest.'),
          p('Missing a payment date can have real consequences. Some contracts allow the supplier to cancel the booking and keep the deposit if the balance is late. Even when it does not come to that, a late scramble for money is stressful and can push couples onto credit.'),
          p('As soon as you sign each contract, put every deposit and balance date into your phone calendar with a reminder a week before each one. Mark deposits as paid on your HitchedSA Budget page, so you always know what is still outstanding.'),
        ],
      },
      {
        heading: 'Scams and Fraud to Watch For',
        blocks: [
          p('Wedding scams are common in South Africa because couples pay large amounts, months in advance, to businesses they often found online and have only met once or twice. Scammers know this. These are the patterns to know about.'),

          h3('12. The "we have changed our bank account" email'),
          p('This is one of the most damaging frauds, because it targets couples who are dealing with a real, legitimate supplier. Criminals hack into the supplier\'s email account, or set up an address that looks almost identical, and wait. When a large payment is due, they send an invoice or a friendly note saying the business has changed banks and giving new account details.'),
          p('The email looks right, uses the right names and often replies to a genuine thread. The couple pays, the money goes to the fraudster, and the real supplier is still waiting for payment. By the time anyone notices, the money has usually been moved on and is very hard to recover.'),
          p('Never act on new banking details sent by email, WhatsApp or SMS. Phone the supplier on a number you already had, not one in the new message, and confirm the account details before you pay. A genuine supplier will be glad you checked.'),

          h3('13. Fake venues and suppliers on social media'),
          p('Some Facebook and Instagram pages are set up purely to take deposits. They copy photos from real venues, photographers or décor companies, offer a price well below the market and push for a quick payment to "secure the date". Once the deposit is paid, the page stops responding or disappears.'),
          p('These pages can look convincing, with hundreds of followers and glowing comments. Followers and comments can be bought, and stolen photos look just as good as real ones.'),
          p('Before you pay, check that the business has a working website, a physical address you can visit and reviews from real couples on more than one platform. Do a reverse image search on a few of their photos to see if they appear elsewhere under another name. Search the business name with the word "scam". If you cannot meet them in person or on a video call, be very cautious.'),

          h3('14. Paying into a personal account'),
          p('Plenty of honest small suppliers are sole traders, so a personal account is not automatically a sign of fraud. But a supplier who asks for payment into a personal account, a cash send, a voucher or a crypto wallet is much harder to hold to account if something goes wrong.'),
          p('Payments to a business account in the company\'s name, against a proper invoice with a registration number and physical address, leave a clear paper trail. That trail matters if you ever need to dispute a payment, lay a complaint or take the matter further.'),
          p('Ask for a formal invoice for every payment, make sure the account name matches the business, and keep proof of payment for everything. If the account name does not match, ask why before paying.'),

          h3('15. A price that is far below everyone else'),
          p('Everyone wants a good deal, and there are genuine bargains out there, especially from talented suppliers who are just starting out. But a price that is dramatically lower than the market is a warning sign, not a win.'),
          p('If ten photographers quote between R15,000 and R25,000 for a full day and one quotes R5,000, that photographer is either brand new, cutting corners on equipment and backup, or not real. A supplier who does not show up on the day, or who loses your photos because they had no backup, is the most expensive option of all.'),
          p('Ask budget suppliers to show full galleries from recent weddings, not just highlights, to give you two past couples you can contact, and to sign a written contract. If they are genuine, they will be happy to do all three.'),

          h3('16. "Win a free wedding" competitions'),
          p('Competitions offering a free wedding, a free honeymoon or a free dress do the rounds on social media regularly. Some are real promotions by real businesses. Others are fake, designed to collect personal information or to charge winners an "admin fee", "delivery fee" or "tax" before they can claim the prize.'),
          p('A legitimate competition will never ask you to pay to claim a prize. Before you enter, check that the competition is announced on the business\'s own website or verified account, not only on a page that shares its name. Be careful about sharing your ID number, address or banking details with anyone who contacts you to say you have won.'),
        ],
      },
      {
        heading: 'Budget Traps',
        blocks: [
          p('Most couples set a budget. Fewer stick to it, and that is rarely because they were careless. It is usually because the budget left out costs that only appear later.'),

          h3('17. No contingency fund'),
          p('Almost every wedding goes over budget somewhere. A few extra guests confirm late, the dress needs more alterations than expected, the photographer stays an extra hour, or the florist\'s price goes up because a flower is out of season. Each item is small on its own, but together they can easily add 5 to 10% to the total.'),
          p('Without a buffer, the overrun lands on a credit card or an overdraft, and the stress arrives in the last few weeks before the wedding.'),
          p('Keep about 10% of your total budget aside as a contingency from the very start, and treat it as untouchable. It is not for upgrades. If you reach the wedding with some of it left over, that is money for the honeymoon or your first months of married life.'),

          h3('18. Forgetting the costs nobody quotes'),
          p('Your first budget is usually built around the big items: venue, catering, photography, attire, flowers and music. The smaller costs are easy to miss because no supplier sends you a quote for them.'),
          p('Think about guest transport or shuttles, accommodation for the wedding party, dress alterations, hair and make-up trials, meals for suppliers who work through the reception, tips for staff, overtime, marriage officer fees, the antenuptial contract, wedding rings, gifts for the wedding party, and the morning-after breakfast. Individually they are modest. Together they can run into tens of thousands of Rand.'),
          p('Add a line for each of these to your budget from day one, even if the figure is a rough estimate. It is much easier to reduce an estimate later than to find money for a cost you forgot.'),

          h3('19. Not asking about backup power'),
          p('Load shedding has been far less frequent than it was a few years ago, but power cuts still happen, especially in rural areas and during storms. A wedding without power means no lights, no sound for the speeches, no music and, often, a kitchen that cannot finish the meal.'),
          p('Venues that hosted weddings through the worst years of load shedding usually have a generator or a large inverter. Some include it in the price; others charge for diesel or charge a fee every time it runs. Hiring a generator at short notice, if the venue does not have one, is expensive and sometimes impossible.'),
          p('Ask the venue what backup power it has, what it can run (kitchen, lights, sound, cold room) and whether there is a fee for using it. If you are using a blank-canvas venue or a marquee, budget for a generator from the start.'),

          h3('20. Financing the wedding with expensive debt'),
          p('Personal loans and credit cards make it easy to pay for a bigger wedding than you can afford. The cost comes later. Unsecured credit in South Africa often carries interest well above 20% a year, so a wedding on credit can end up costing far more than its price tag by the time it is paid off.'),
          p('Starting married life with a large debt also puts pressure on everything else: saving for a home, starting a family or simply having a cushion for emergencies.'),
          p('Set your budget at what you can save before the date, plus any contributions from family that are confirmed rather than hoped for. If the numbers do not work, trim the guest list first. It is the single biggest lever on cost, because nearly every other expense scales with the number of guests.'),

          h3('21. Budgeting the traditional and white weddings separately'),
          p('Many South African couples have more than one wedding event. There may be lobola negotiations, umembeso or another gift exchange, a traditional ceremony and a white wedding, sometimes months apart and often hosted by different sides of the family.'),
          p('When each event is budgeted on its own, the first one or two tend to take more than planned and the last one gets squeezed. Venue deposits for the white wedding can clash with the costs of the traditional ceremonies, or the other way round.'),
          p('Plan one combined budget that covers every ceremony from the start, and agree early with both families who is paying for what. Our lobola guides explain the costs involved in each culture\'s process, which helps when you are building that budget.'),
        ],
      },
      {
        heading: 'Legal and Paperwork Mistakes',
        blocks: [
          p('The legal side of getting married is easy to push to the bottom of the list, because it feels less exciting than flowers and food. But mistakes here can last far longer than the wedding day.'),

          h3('22. Signing the antenuptial contract too late'),
          p('In South Africa, if you marry without an antenuptial contract (ANC), you are automatically married in community of property. That means your assets and your debts are combined into one joint estate, including debts either of you had before the wedding. For some couples that is the right choice, but many people end up in community of property simply because they ran out of time.'),
          p('An ANC has to be drawn up and signed in front of a notary before the wedding, and then registered at the Deeds Office. If you miss that window, changing your marital property system afterwards is not a quick form. It generally means an application to the High Court, which is slower and much more expensive than the ANC would have been.'),
          p('Speak to a notary two to three months before the wedding, and no later than six weeks before. Decide whether you want to marry in community of property, out of community with the accrual system, or out of community without accrual, and make sure you understand what each means for you both. Then sign well before the date, not in the final week.'),

          h3('23. Assuming your officiant can legally marry you'),
          p('Many couples want a friend, family member, celebrant or their own minister to lead the ceremony. That is a lovely idea, but only certain people can legally solemnise a marriage in South Africa: Home Affairs officials and marriage officers who have been designated under the law. A minister of religion is not automatically a marriage officer; they need to be designated.'),
          p('If your officiant is not a designated marriage officer, the ceremony can still be beautiful, but you will not be legally married. Couples sometimes only discover this when they try to register the marriage or apply for a new ID.'),
          p('Ask your officiant to confirm that they are a designated marriage officer, and ask what paperwork they will need from you beforehand. If they are not, arrange a short legal signing with a marriage officer or at Home Affairs, either on the day or shortly before.'),

          h3('24. Not registering a customary marriage'),
          p('A customary marriage that meets the legal requirements is valid in South African law, whether or not it is registered. Registration does not create the marriage, but it is the easiest way to prove it later.'),
          p('That proof matters more than most couples expect. Without a marriage certificate, it can be difficult to claim from a spouse\'s estate, add a spouse to medical aid, claim pension or insurance benefits, or apply for a home loan together. Families sometimes dispute an unregistered marriage after a death, which leaves the surviving spouse in a very difficult position.'),
          p('Register your customary marriage at Home Affairs. Both spouses usually need to attend, with witnesses and a representative from each family, and you will need your IDs and proof of the marriage, such as the lobola agreement or letters. Our lobola guides explain the documents in more detail.'),

          h3('25. Leaving the name change for later, or doing it too early'),
          p('If one of you is changing surnames, the timing matters, especially if you are travelling for the honeymoon. Airlines and immigration officials check that the name on your ticket matches the name in your passport exactly.'),
          p('Couples sometimes book honeymoon flights in their new married name, then arrive at the airport with a passport that still shows the old one, and are refused boarding. Others start the name change before the honeymoon and are left without a passport that matches their ID while the new one is still being processed.'),
          p('Book all honeymoon travel in the name on your current passport, and travel on that passport. Start the name change at Home Affairs once you are back, then update your bank, employer, medical aid and other records once the new ID is issued.'),
        ],
      },
      {
        heading: 'Guest List Mistakes',
        blocks: [
          p('Your guest list drives almost every other cost, from the size of the venue to the number of plates, chairs and favours. Small slips here have a large knock-on effect.'),

          h3('26. No firm RSVP deadline'),
          p('Caterers and venues need final numbers, usually two to three weeks before the wedding, so they can order food, plan staff and set the room. If your invitations do not give a firm RSVP date, many guests will simply not reply, or will reply in the final week.'),
          p('That leaves you chasing people on WhatsApp at the busiest point in your planning, and guessing at numbers. Guess too high and you pay for meals nobody eats. Guess too low and guests arrive to find no seat with their name on it.'),
          p('Set an RSVP date four to six weeks before the wedding, print it clearly on the invitation and follow up the day after it passes. Keep every reply in one list, such as the HitchedSA guest list, so your final numbers are always up to date.'),

          h3('27. Unclear plus-ones and children'),
          p('If an invitation is addressed vaguely, some guests will assume they can bring a partner, a new date or their children. Each unexpected guest costs a full plate and a seat, and at a venue with a strict capacity, a few extra people can cause real problems.'),
          p('Address each invitation to exactly the people invited, by name. If you are not inviting children, say so politely but clearly on the invitation and on your RSVP form, and be ready to repeat it to the few people who ask. If you are offering plus-ones, decide your rule early and apply it consistently, so nobody feels singled out.'),

          h3('28. Inviting more people than the venue holds'),
          p('In the excitement of getting engaged, some couples send save-the-dates or tell friends they are invited before the venue is booked. Later they fall in love with a venue that seats 100, and realise they have already invited 150.'),
          p('Uninviting people is awkward and can damage relationships. It is far easier not to invite them in the first place.'),
          p('Book the venue first, then build the guest list to fit its comfortable seated capacity. Be careful with capacity figures: a venue that "holds 200" may mean 200 standing for cocktails, not 200 seated at round tables with a dance floor. Ask for the seated number with your layout.'),
        ],
      },
      {
        heading: 'Season, Weather and On-the-Day Mistakes',
        blocks: [
          p('However well you plan, the day itself brings things you cannot control. What you can control is how much room you leave for them.'),

          h3('29. No plan B for the weather'),
          p('South Africa\'s weather varies a lot by region and season. Highveld summers bring sudden late-afternoon thunderstorms. The Western Cape has the strong south-easter in summer and rain in winter. The KwaZulu-Natal coast can be hot and humid, and the Lowveld is very hot in summer. An outdoor ceremony with no cover can go from perfect to soaked in ten minutes.'),
          p('Many venues say they have a wet-weather option, but it may be a smaller room, a marquee that costs extra, or a space that is already set for the reception.'),
          p('Agree a proper plan B with the venue: where the ceremony moves to, who makes the call and by what time on the day. Make sure your décor and flower suppliers know about it too, so they can set up for both options if needed.'),

          h3('30. Booking peak dates without comparing prices'),
          p('The most popular wedding dates are Saturdays from October to April, long weekends and the December holidays. Venues and suppliers charge the most on these dates, and guests also pay more for accommodation and travel, if they can find it at all.'),
          p('Many couples pick a date for sentimental reasons or because it is the first free Saturday, without checking what a different day would cost.'),
          p('Ask for quotes on a Friday, a Sunday and a winter date alongside your preferred Saturday. Savings of 20 to 40% on the venue are common, and some suppliers lower their rates too. Winter weddings in particular can be beautiful, with fireplaces, rich colours and venues that are much easier to book.'),

          h3('31. A timeline with no slack'),
          p('On paper, a wedding day timeline looks tidy: hair and make-up at nine, ceremony at three, photos at four, reception at six. In practice, hair runs late, someone forgets the rings, traffic between the church and the reception is heavier than expected, and family photos take twice as long as planned because an uncle has wandered off.'),
          p('A timeline with no slack means every small delay pushes everything else back. The light for your couple photos fades, the food sits waiting and the speeches start late.'),
          p('Add 15 minutes of buffer around every major part of the day. Write out a list of family photo groups in advance and give it to someone who knows both families, so they can gather people quickly. Check sunset time for your date and plan couple photos around it.'),

          h3('32. Being the contact person on the day'),
          p('If every supplier has only your number, every question and problem on the day will come to you. The florist cannot find the side entrance, the DJ needs the playlist, a delivery is late. You end up spending your wedding day on your phone.'),
          p('Give one trusted person, or a professional coordinator, a copy of the timeline, all supplier contacts and any final payments that need handing over on the day. Tell every supplier that this person is their contact. Then put your phone away and enjoy the day you have spent so long planning.'),
        ],
      },
      {
        heading: 'A Quick Checklist Before You Pay Anyone',
        blocks: [
          p('Before every deposit or payment, run through these six questions. If the answer to any of them is no, stop and sort it out first.'),
          {
            type: 'list',
            items: [
              'Do I have the total cost in writing, including VAT, service and compulsory extras?',
              'Have I read the full contract, including cancellation and postponement terms?',
              'Do I know what happens if the supplier cancels?',
              'Have I confirmed the bank details by phone, on a number I already had?',
              'Am I paying a business account against a proper invoice?',
              'Is the payment date in my calendar, with a reminder set?',
            ],
          },
          p('Keep every contract, invoice and proof of payment in one folder, and keep your HitchedSA budget up to date as you pay. It takes a few minutes each time, and it is what protects you if anything goes wrong.'),
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the biggest wedding planning mistake in South Africa?',
        a: 'Booking the venue before knowing the full cost. Many venues require their own caterer, and a R30,000 venue hire fee can come with R95,000 of catering for 100 guests. Always get venue, catering and bar costs together before signing.',
      },
      {
        q: 'How much deposit do South African wedding venues ask for?',
        a: 'Usually 30 to 50% of the venue fee as a holding deposit, with the balance due 30 to 60 days before the wedding. Read the contract before you pay, because the deposit is often lost if you cancel.',
      },
      {
        q: 'How do I avoid wedding supplier scams?',
        a: 'Check that the business has a website, a physical address and real reviews, pay only into a business account against an invoice, and never accept new banking details by email without phoning the supplier on a number you already had.',
      },
      {
        q: 'Do we need an antenuptial contract before the wedding?',
        a: 'If you do not want to be married in community of property, yes. In South Africa an antenuptial contract must be signed before a notary before the wedding. Without one, the marriage is automatically in community of property.',
      },
      {
        q: 'Can any pastor or friend marry us legally in South Africa?',
        a: 'No. Only a Home Affairs official or a designated marriage officer can legally solemnise a marriage. Ask your officiant to confirm that they are designated, or arrange a separate legal signing.',
      },
      {
        q: 'How much contingency should we keep in a wedding budget?',
        a: 'About 10% of the total budget. It covers the small overruns that almost every wedding has, such as extra hours, alterations or extra tables, without putting them on a credit card.',
      },
    ],
  },
}
