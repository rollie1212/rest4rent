import {paths} from './seo.mjs'

const broker={
 name:'Artem Starikov',phone:'+420 773 152 421',email:'restconsult@seznam.cz',ico:'21281378'
}
export function founder(lang,base){
 const c=about[lang]
 return {'@type':'Person','@id':base+paths.about+'#artem',name:broker.name,
  jobTitle:c.role,description:c.bio,telephone:broker.phone.replaceAll(' ',''),
  email:broker.email,identifier:{'@type':'PropertyValue',propertyID:'IČO',value:broker.ico},
  knowsLanguage:['cs','en','uk','ru']}
}

export const about={
 cs:{
 role:'Zakladatel rest4rent a realitní zprostředkovatel',
 bio:'Artem působí na českém realitním trhu od roku 2017. Specializuje se na prodej gastronomických podniků, komerčních nemovitostí a investice v hotelnictví. Absolvoval dva magisterské programy v oblasti práva a financí a v Česku složil profesní zkoušku realitního zprostředkovatele.',
 experience:'Sám zakládal a provozoval gastronomické podniky, věnoval se marketingu a rozvoji technologických startupů. Více než 16 let se zabývá pivovarnictvím a pivní kulturou. Při posuzování podniku proto bere v úvahu i každodenní provoz a zkušenosti místních restauratérů a pivovarníků.',
 label:'O nás',title:'Prodej restaurací, kaváren a hotelů v Praze',
 desc:'V Praze zprostředkováváme prodej restaurací, barů, kaváren a hotelů. Pomáháme také s komerčními a rezidenčními nemovitostmi. Zkušenosti od roku 2017.',
 heading:'Specialisté na prodej gastronomických podniků a nemovitostí',
 intro:'V rest4rent pomáháme majitelům prodat podnik a kupujícím najít provozovnu, která odpovídá jejich plánu. Na českém trhu se pohybujeme od roku 2017. Nejčastěji pracujeme s restauracemi, kavárnami, bary a hotely v Praze.',
 services:'Naše specializace',
 areas:[
 ['Restaurace, kavárny a bary','Zprostředkováváme prodej podniku i s nemovitostí nebo převzetí pronajaté provozovny za odstupné. Od bister a rozvozových kuchyní po pekárny, minipivovary a franšízy prověřujeme tržby, nájemní podmínky i vybavení a koordinujeme předání.','Podniky na prodej'],
 ['Hotely a ubytování','Při prodeji či pronájmu hotelů, penzionů, hostelů a apartmánových domů sledujeme obsazenost, průměrnou cenu pokoje a náklady na provoz. S investory posuzujeme také stav budovy a možnosti rozšíření.','Probrat investici do hotelu'],
 ['Komerční prostory a kanceláře','V Praze i dalších regionech hledáme kanceláře, obchody, sklady a prostory pro výrobu či gastronomii. Při výběru porovnáváme dostupnost, provozní náklady a vhodnost pro konkrétní záměr.','Obchodní provozovny'],
 ['Byty a domy','Pomáháme s koupí, prodejem i pronájmem bytů, rodinných a činžovních domů. Pro prodávající připravíme cenový návrh a prezentaci, s kupujícími porovnáme investiční možnosti.','Byty v Praze']],
 approach:'Jak pracujeme',
 practice:'Sami jsme zakládali a provozovali gastronomické podniky. Proto nás zajímá, kolik po zaplacení nájmu, lidí a surovin skutečně zbývá a co se po převzetí změní. Při porovnávání nabídek využíváme také datovou analýzu a AI. Právní část řešíme s odborníky.',
 international:'Při neveřejném prodeji předem dohodneme, které informace můžeme sdílet. Poté přímo oslovíme vybrané české i zahraniční investory. Podnikatelům ze zahraničí, včetně Ukrajiny, pomáháme od první prohlídky po předání. Mluvíme česky, anglicky, ukrajinsky a rusky.',
 faq:'Časté otázky',
 questions:[
 ['Na co se rest4rent specializuje?','Na prodej a převzetí fungujících podniků v gastronomii a hotelnictví, především v Praze.'],
 ['Jak prodat restauraci nebo kavárnu v Praze?','Nejdříve projdeme výsledky hospodaření a nájemní smlouvu. Připravíme nabídku, oslovíme zájemce, zajistíme prohlídky a pomůžeme vyjednat podmínky předání.'],
 ['Co rozhoduje o ceně podniku?','Porovnáváme obrat a provozní zisk, výši a délku nájmu, vybavení, lokalitu, stálou klientelu, značku a prostor pro růst.'],
 ['Lze převzít restauraci v pronájmu?','Ano, formou převzetí provozovny za odstupné. Postup závisí na smlouvě a podmínkách pronajímatele.'],
 ['Můžete prodat podnik bez inzerce?','Ano. S majitelem vybereme okruh zájemců a domluvíme rozsah sdílených údajů.'],
 ['Zprostředkováváte také prodej hotelů?','Ano, řešíme prodej i pronájem hotelů, penzionů a aparthotelů.'],
 ['Pomůžete s prodejem bytu nebo kanceláře?','Ano, zajišťujeme také prodej a pronájem bytů, domů, kanceláří a obchodních prostor.'],
 ['Kolik stojí vaše služby?','Provize závisí na typu nemovitosti nebo podniku, rozsahu práce a náročnosti transakce. Domluvíme ji předem.']],
 contact:'Kontaktujte nás',cta:'Sjednat nezávaznou konzultaci',city:'Praha, Česká republika'},
 ru:{
 role:'Основатель rest4rent и брокер по недвижимости',
 bio:'Артём работает на чешском рынке недвижимости с 2017 года. Специализируется на продаже заведений общепита, коммерческой недвижимости и инвестициях в гостиничный бизнес. Получил две магистерские степени в области права и финансов и сдал в Чехии профессиональный экзамен брокера по недвижимости.',
 experience:'Артём сам открывал заведения и управлял ими, занимался маркетингом и развивал технологические стартапы. Более 16 лет он занимается пивоварением и пивной культурой. При оценке бизнеса учитывает, как устроена ежедневная работа заведения, и опирается на опыт местных рестораторов и пивоваров.',
 label:'О нас',title:'Продажа ресторанов, кафе и отелей в Праге',
 desc:'Помогаем продавать рестораны, бары, кафе и отели в Праге, подбирать коммерческую и жилую недвижимость. Работаем на чешском рынке с 2017 года.',
 heading:'Специалисты по продаже ресторанного бизнеса и недвижимости',
 intro:'В rest4rent мы помогаем владельцам продать бизнес, а покупателям найти заведение под свой проект. На чешском рынке работаем с 2017 года. Чаще всего к нам обращаются по поводу ресторанов, кафе, баров и отелей в Праге.',
 services:'С чем мы работаем',
 areas:[
 ['Рестораны, кафе и бары','Помогаем продать бизнес вместе с помещением или передать работающую точку в арендуемом помещении за отступные. Работаем с бистро, кухнями доставки, пекарнями, мини-пивоварнями и франшизами. Изучаем выручку, аренду и состав оборудования, координируем передачу.','Готовый бизнес в Праге'],
 ['Отели и гостевые дома','При продаже и аренде гостиниц, хостелов и апарт-отелей сопоставляем загрузку, среднюю цену номера и расходы. Вместе с инвестором оцениваем состояние здания и возможность расширения.','Обсудить инвестиции в отель'],
 ['Коммерческие помещения и офисы','Подбираем магазины, офисы, склады, помещения для производства и общепита в Праге и других регионах Чехии. Сравниваем транспортную доступность и затраты на эксплуатацию с учётом задач бизнеса.','Торговые помещения'],
 ['Квартиры и дома','Помогаем купить, продать или сдать квартиру, частный или доходный дом. Для продавца готовим оценку и презентацию, с покупателем сравниваем варианты для инвестиций.','Квартиры в Праге']],
 approach:'Как мы работаем',
 practice:'Мы сами открывали заведения и управляли ими. Поэтому разбираемся, сколько остаётся после оплаты аренды, зарплат и закупок и как изменятся расходы у нового владельца. Для сравнения предложений используем аналитику и ИИ. К юридической части сделки привлекаем профильных специалистов.',
 international:'При закрытой продаже заранее согласуем с владельцем, что можно раскрывать, и напрямую обращаемся к выбранным инвесторам из Чехии и других стран. Сопровождаем иностранных предпринимателей, в том числе из Украины, от первого просмотра до передачи бизнеса. Говорим на чешском, английском, украинском и русском.',
 faq:'Частые вопросы',
 questions:[
 ['На чём специализируется rest4rent?','Основное направление — продажа и передача действующих заведений общепита и гостиничного бизнеса, прежде всего в Праге.'],
 ['Как продать ресторан или кафе в Праге?','Начнём с финансовых показателей и договора аренды. Подготовим предложение, найдём покупателей, организуем просмотры и поможем согласовать условия передачи.'],
 ['От чего зависит цена бизнеса?','Учитываем оборот и операционную прибыль, ставку и срок аренды, оборудование, расположение, постоянную аудиторию, бренд и возможности роста.'],
 ['Можно продать ресторан в арендованном помещении?','Да, возможна передача бизнеса за отступные. Порядок зависит от договора и условий арендодателя.'],
 ['Можно обойтись без публичного объявления?','Да. Заранее обсудим круг покупателей и объём информации, которую можно им передать.'],
 ['Вы работаете с отелями?','Да, помогаем продавать и сдавать в аренду гостиницы, гостевые дома и апарт-отели.'],
 ['Поможете продать квартиру или офис?','Да, занимаемся продажей и арендой квартир, домов, офисов и торговых помещений.'],
 ['Сколько стоят ваши услуги?','Комиссия зависит от типа объекта, объёма работы и сложности сделки. Размер и условия согласуем заранее.']],
 contact:'Связаться с нами',cta:'Записаться на консультацию',city:'Прага, Чехия'},
 en:{
 role:'Founder of rest4rent and real estate broker',
 bio:'Artem has worked in Czech real estate since 2017. He specialises in hospitality business sales, commercial property and hotel investments. He holds two master’s degrees in law and finance and passed the Czech professional examination for real estate brokers.',
 experience:'Artem has opened and run hospitality businesses, worked in marketing and helped develop technology startups. He has been involved in brewing and beer culture for over 16 years. When assessing a business, he draws on his experience of day-to-day operations and his relationships with local restaurateurs and brewers.',
 label:'About us',title:'Restaurant, café and hotel sales in Prague',
 desc:'We broker sales of restaurants, cafés, bars and hotels in Prague and help clients buy, sell and lease commercial and residential property. Active since 2017.',
 heading:'Specialists in hospitality business sales and real estate',
 intro:'At rest4rent, we help owners sell their businesses and buyers find venues that fit their plans. We have worked in the Czech market since 2017, focusing on restaurants, cafés, bars and hotels in Prague.',
 services:'Our specialisms',
 areas:[
 ['Restaurants, cafés and bars','We arrange sales that include the property and takeovers of businesses in leased premises. From delivery kitchens and bistros to bakeries, microbreweries and franchises, we review revenue, lease terms and equipment and coordinate the handover.','Browse businesses'],
 ['Hotels and accommodation','For hotel, guesthouse, hostel and serviced apartment sales and leases, we compare occupancy, average room rates and operating costs. We also help investors assess building condition and room for expansion.','Discuss a hotel investment'],
 ['Commercial property and offices','We source shops, offices, warehouses, production facilities and food service premises across Prague and the Czech Republic. We assess access, running costs and suitability for your business.','Browse retail premises'],
 ['Apartments and houses','We help clients buy, sell and rent apartments, houses and residential buildings. We advise owners on pricing and marketing and help buyers compare investment options.','Browse Prague apartments']],
 approach:'How we work',
 practice:'We have opened and run hospitality businesses ourselves. We look at what remains after rent, wages and supplies, and which costs may change after a takeover. We use data analysis and AI to compare listings and work with legal professionals on transaction documents.',
 international:'For an off-market sale, we agree what to disclose with the owner before contacting selected Czech and international investors directly. We support overseas entrepreneurs, including those from Ukraine, from first viewing to handover. We speak Czech, English, Ukrainian and Russian.',
 faq:'Frequently asked questions',
 questions:[
 ['What does rest4rent specialise in?','We focus on sales and takeovers of operating food service and accommodation businesses, primarily in Prague.'],
 ['How do I sell a restaurant or café in Prague?','We review your accounts and lease, prepare the offer, approach buyers, arrange viewings and negotiate handover terms with you.'],
 ['What determines the value of a business?','We consider turnover, operating profit, rent and lease duration, equipment, location, repeat customers, brand and potential for growth.'],
 ['Can I sell a restaurant in rented premises?','Yes. A buyer can take over the business for a transfer fee. The arrangements depend on your lease and the landlord’s terms.'],
 ['Can I sell without a public listing?','Yes. We agree with you which buyers to approach and what information to share privately.'],
 ['Do you handle hotel sales?','Yes, we arrange sales and leases of hotels, guesthouses and aparthotels.'],
 ['Can you sell my apartment or office?','Yes, we handle sales and rentals of apartments, houses, offices and retail units.'],
 ['How much do you charge?','Our commission depends on the type of business or property, the work involved and the complexity of the deal. We agree terms up front.']],
 contact:'Contact us',cta:'Arrange a no-obligation consultation',city:'Prague, Czech Republic'}
}

export function aboutPage(lang,prefix,arrow){
 const c=about[lang], targets=[paths.business,null,paths.shops,paths.flats]
 return `<section class="about">
 <div class="aboutLead"><div><h1>${c.heading}</h1><p>${c.intro}</p><a href="#contact">${c.contact} ↓</a></div>
 <img src="/4.webp" alt="" fetchpriority="high"></div>
 <h2>${c.services}</h2><div class="areas">${c.areas.map(([title,text,link],i)=>`<div><h3>${title}</h3><p>${text}</p>${targets[i]?`<a href="${prefix+targets[i]}">${link} →</a>`:`<button data-contact="${link}">${link} →</button>`}</div>`).join('')}</div>
 <div class="story"><h2>${c.approach}</h2><div><p>${c.practice}</p><p>${c.international}</p></div></div>
 <div class="story" id="artem"><div><h2>${lang==='ru'?'Артём Стариков':broker.name}</h2><p>${c.role}</p></div>
 <div><p>${c.bio}</p><p>${c.experience}</p></div></div>
 <div class="story"><h2>${c.faq}</h2><div>${c.questions.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>
 <div class="story" id="contact"><div><h2>${c.contact}</h2><p>${broker.name} · IČO ${broker.ico}<br>${c.city}</p></div>
 <div><address><a href="tel:${broker.phone.replaceAll(' ','')}">${broker.phone}</a>
 <a href="mailto:${broker.email}">${broker.email}</a></address>
 <button class="btn" data-contact="${c.label} · ${c.cta}">${c.cta} ${arrow}</button></div></div></section>`
}
