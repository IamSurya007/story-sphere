// Seeds a demo writer and an original serial story so you can see how the
// platform looks with real content.
//
//   node prisma/seed-demo-story.js           # add (or refresh) the demo
//   node prisma/seed-demo-story.js --remove  # delete the demo writer and story
//
// The demo writer has no password and no linked Google account, so nobody can
// sign in as them. Removing the user also deletes their stories (cascade).
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const DEMO_EMAIL = 'demo-writer@storysphere.test'

const author = {
  name: 'Anaya Vardhan',
  handle: 'anaya_tides',
  bio:
    'I grew up two streets from the sea in coastal Andhra and still write with the window open.\n' +
    'Magical realism, fishing villages, and grandmothers who know more than they say. New chapter every Sunday.',
}

const story = {
  title: 'The Salt Ledger',
  synopsis:
    'When her grandmother dies, nineteen-year-old Lasya inherits a ledger that every fisherman in Pedapatnam ' +
    'seems to know about except her. It does not record money. It records what the sea owes the village, and ' +
    'what the village owes the sea. The last entry, written on the day her grandmother died, says the sea owes ' +
    'them one life, to be collected before the new moon. That is four days away, and Ramulu’s son has not ' +
    'come back from fishing.',
  genre: 'Fantasy',
  language: 'en',
  contentRating: 'GENERAL',
  status: 'ONGOING',
  tags: ['magical realism', 'coastal', 'andhra', 'family'],
}

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)

// Chapter HTML uses the same tags the editor produces.
const chapters = [
  {
    title: 'What the Tide Owes',
    publishedAt: daysAgo(21),
    content: `
<p>Ammamma died on a Tuesday in the season of the north wind, and by Thursday the whole of Pedapatnam had come to ask Lasya what the ledger said.</p>
<p>She did not know what the ledger said. She knew where it was kept: in the tin trunk under the cot, wrapped in a blue cotton sari worn soft as skin. She knew that no one but Ammamma was allowed to open it. For nineteen years that rule had seemed as fixed as the tide tables pinned to the wall of the fisheries office. Now the hand that had enforced it was ash in the Krishna, and the trunk sat under the cot like a held breath.</p>
<p>"Your grandmother kept accounts," said Ramulu, the boat-owner, standing in the doorway with his slippers still on, which Ammamma would never have allowed. "Everyone knows this."</p>
<p>"Accounts of what?"</p>
<p>He looked at her as though she had asked what the sea was made of. "Of what is owed."</p>
<p>Behind him the lane was full. Kanakamma from the net-mending ground. The two Satyam brothers, who had not spoken to each other since the year of the broken engine. Women with steel tumblers of tea they had not drunk. None of them came in. They stood at the threshold the way people stand at the edge of a temple tank, as if the floor of the house had become something you should not step on with dirty feet.</p>
<p>Lasya had come home from the polytechnic in Vijayawada for the funeral with one bag and a fluid mechanics textbook she had not opened. She was supposed to go back on Monday. She had a lab practical on Wednesday: flow through a venturi meter, the difference in pressure that tells you how fast water is moving. It occurred to her, standing there with forty people watching her, that she had always been better at measuring water than at understanding the people who lived beside it.</p>
<p>She pulled the trunk out.</p>
<p>The ledger was smaller than she had imagined, a cloth-bound account book of the kind the ration shop used, its spine mended twice with tailor's thread. The pages were ruled into columns. Ammamma's Telugu leaned forward as if it were walking into the wind.</p>
<p>The first column was dates. The second was names: boats, mostly. <em>Gangamma. Sri Lakshmi. Satyam's New Boat.</em> The third column, where a ration book would have rupees, held something else.</p>
<blockquote>One net, mended without being touched.<br>Three days of calm in the month of Karthika.<br>Satyam's boy, returned.<cite>— the ledger, 1998</cite></blockquote>
<p>She turned the pages faster. Forty years of entries, then fifty. Some lines were struck through with a single neat stroke, the way you strike through a debt that has been paid. Others were not.</p>
<p>The last entry was dated the Tuesday Ammamma died. The ink was darker there, pressed hard, as if she had known it would be the last thing she wrote.</p>
<blockquote>Balance: the sea owes Pedapatnam one life.<br>Collect before the new moon.</blockquote>
<p>Lasya laughed. It came out of her before she could stop it, a short, wrong sound in the quiet house, and in the doorway Ramulu flinched as though she had dropped something precious.</p>
<p>"It's a notebook," she said. "Ammamma wrote things down. That's all."</p>
<p>Nobody answered her. Out past the casuarina trees the boats were coming in, and Lasya counted them without meaning to, the way everyone in Pedapatnam counted boats.</p>
<p>Eleven. There should have been twelve.</p>
<p>Ramulu was not looking at the ledger any more. He was looking at the water.</p>`,
  },
  {
    title: 'The First Debt',
    publishedAt: daysAgo(14),
    content: `
<p>The missing boat was the <em>Sri Lakshmi</em>, and on it was Kiran, Ramulu's son, who had once put a crab down the back of Lasya's school uniform and had never apologised.</p>
<p>By the second evening the coast guard had been called, and the coast guard had said what the coast guard always said: the weather was fair, the boat was probably drifting with a dead engine, and the fishermen should stop taking out boats that were older than the men steering them.</p>
<p>Lasya went to the net-mending ground because it was the only place in the village where people talked without looking at her.</p>
<p>Kanakamma was there, as she had been every afternoon for as long as anyone could remember, her feet planted in a nest of green nylon, a wooden shuttle moving through her fingers faster than Lasya could follow. She did not look up.</p>
<p>"You want to know if it's true," she said.</p>
<p>"I want to know why everyone thinks it's true."</p>
<p>Kanakamma bit through a thread. "Nineteen seventy-seven. You know what happened in seventy-seven?"</p>
<p>Lasya did. Every child on this coast knew. The cyclone had come in at night with no name and no warning that anyone had listened to, and in the morning the villages south of Machilipatnam were simply gone, as though someone had wiped a slate. Ten thousand people. Some said many more.</p>
<p>"Pedapatnam lost four," Kanakamma said. "Four. The village on either side of us lost everyone." She held the shuttle still for the first time. "Your grandmother walked down to the water that night with the book. I saw her. The wind was taking the roofs off and she stood there reading out loud like a clerk at the panchayat office. Reading what the sea owed us."</p>
<p>"And the sea paid."</p>
<p>"The sea always pays," Kanakamma said. "That is not the frightening part."</p>
<p>She went back to her net and would say nothing else.</p>
<p>That night Lasya lay on the cot above the trunk and tried to think like an engineer. Small sample size. Survivorship bias. A village that happened to sit on a slightly higher ridge of sand. A grandmother who was brave and a little theatrical and who had given frightened people a story to hold onto. She built the explanation carefully, like a retaining wall, and then she lay in the dark and listened to it fail to hold anything back.</p>
<p>Three days to the new moon.</p>
<p>At two in the morning she got up, took the ledger out of its sari, and walked down to the shore.</p>
<p>The sand was cold. The water was very calm, which was somehow worse. She felt like a fool: a girl in a polytechnic hoodie holding an old ration book over the Bay of Bengal. She opened it to the last page anyway.</p>
<p>Her voice came out thin. She read the entry once, in Telugu, the way Ammamma would have.</p>
<blockquote>The sea owes Pedapatnam one life. Collect before the new moon.</blockquote>
<p>Nothing happened. A dog barked somewhere behind the ice factory. The water folded itself onto the sand and drew back.</p>
<p>She was closing the book when she saw it: a single light, very far out, lower than a star. It did not blink like a buoy.</p>
<p>It was moving toward the shore.</p>`,
  },
  {
    title: 'Low Water',
    publishedAt: daysAgo(6),
    content: `
<p>The <em>Sri Lakshmi</em> came in at dawn with her engine dead and her nets still folded, riding the tide so gently that she grounded on the sand without a sound.</p>
<p>Kiran was asleep in the bottom of the boat. When they woke him he did not know where he was, and when he understood he began to cry, which nobody in Pedapatnam would ever mention to him again.</p>
<p>He told it later, at Ramulu's house, with half the village crowded into the front room and the other half listening through the window bars. The engine had died the first evening. They had drifted south and east, further than he had ever been, until the water changed colour. On the third night, he said, the current had turned.</p>
<p>"Not slowly," he said. "All at once. Like a hand under the boat. It picked us up and turned us around and carried us home."</p>
<p>He was looking at Lasya when he said it.</p>
<p>Everyone was looking at Lasya.</p>
<p>They brought her things all that day: a fish wrapped in newspaper, a steel tiffin of pulihora, a pair of silver anklets that had belonged to someone's mother. Ramulu touched her feet, an old man touching a girl's feet, and she was so shocked she forgot to step back. The Satyam brothers stood side by side at her door and, for the first time in eleven years, agreed about something.</p>
<p>She smiled and said thank you and felt sick.</p>
<p>Because the thing was, she could explain it. Ocean currents reverse. Offshore winds drop at night. A boat drifting on a gyre will eventually come back past its starting point if you wait long enough and are lucky enough. She could have drawn it for them on the back of her lab notebook with arrows.</p>
<p>She could explain everything except the light.</p>
<p>That evening, when the last visitor had gone, she took the ledger out to put it away properly, to wrap it in Ammamma's sari and push it back under the cot where it belonged. It fell open in her hands at the last page.</p>
<p>The entry about the debt had been struck through with a single neat line, the way you strike through something that has been paid.</p>
<p>Below it was a new line.</p>
<p>The ink was not Ammamma's. It was not any ink Lasya had seen: thin, greyish, faintly glittering where the lamplight caught it, the colour of the line the sea leaves on the sand when it goes out. The handwriting leaned backward, away from the wind.</p>
<blockquote>Paid.<br>Balance: Pedapatnam owes the sea.<br>Collect at low water.</blockquote>
<p>Lasya sat on the floor of her grandmother's house for a long time with the book open on her knees.</p>
<p>Then she got up and found the tide tables.</p>`,
  },
  {
    // Draft: only the author sees this, readers get "3 chapters"
    title: 'The Other Column',
    publishedAt: null,
    content: `
<p>Low water was at 4:12 on Friday afternoon.</p>
<p>[Draft: Lasya goes back through the ledger and finds the entries that were never struck through. What did the village promise in 1977?]</p>`,
  },
]

const toStoryContent = (list) => list.map((c) => `<h2>${c.title}</h2>${c.content.trim()}`).join('')

async function remove() {
  const user = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } })
  if (!user) {
    console.log('No demo writer found; nothing to remove.')
    return
  }
  await prisma.user.delete({ where: { id: user.id } })
  console.log(`Removed demo writer @${user.handle} and their stories.`)
}

async function seed() {
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: author,
    create: { email: DEMO_EMAIL, ...author, createdAt: daysAgo(30) },
  })

  // Refresh: replace any earlier copy of the demo story
  await prisma.story.deleteMany({ where: { userId: user.id, title: story.title } })

  const created = await prisma.story.create({
    data: {
      ...story,
      userId: user.id,
      visibility: 'PUBLIC',
      showAuthor: true,
      imageUrls: [],
      content: toStoryContent(chapters),
      createdAt: daysAgo(22),
      chapters: {
        create: chapters.map((c, i) => ({
          title: c.title,
          order: i + 1,
          content: c.content.trim(),
          publishedAt: c.publishedAt,
          createdAt: c.publishedAt ?? daysAgo(1),
        })),
      },
    },
  })

  console.log(`Demo writer: /u/${user.handle}`)
  console.log(`Story:       /story/${created.id}`)
}

;(process.argv.includes('--remove') ? remove() : seed())
  .catch((e) => {
    console.error('Demo seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
