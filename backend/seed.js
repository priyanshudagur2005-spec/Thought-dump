require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Thought = require('./models/Thought');
const Comment = require('./models/Comment');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/thoughtdump';

const sampleThoughts = [
  { content: "I've been thinking about how life is basically just one giant meme that nobody asked to be part of. Every day I wake up and think 'okay today I'll be productive' and then 8 hours later I've watched 47 videos of cats falling off tables. The funniest part is that my cat is RIGHT THERE and she's never fallen off anything. She's better at life than I am. I have a degree. She has a tail. We're both unemployed but somehow she's thriving. I've started asking her for career advice. She blinked at me twice which I'm choosing to interpret as 'invest in naps'. Best advice I've ever gotten honestly. Fully applying this wisdom to my entire life strategy going forward.", category: 'Funny', mood: 'Happy' },
  { content: "There's this overwhelming pressure to have it all figured out by 25. Like society decided that's the deadline for being a fully functioning adult with a career, a relationship, and a skincare routine. I'm 24 and still figuring out how to fold fitted sheets. My mom makes it look effortless but every time I try the sheet becomes a cursed fabric portal to another dimension. I've watched 12 tutorials. The sheet knows. It mocks me. Anyway, I think we need to collectively agree that life doesn't come with a syllabus and that's actually terrifying but also kind of freeing. None of us know what we're doing. Some of us just pretend better than others and have nicer sheets.", category: 'Life', mood: 'Confused' },
  { content: "Confession time: I've been pretending to understand crypto for two years now. I nod along at dinner parties. I say things like 'the fundamentals are solid' and 'it's all about the blockchain ecosystem'. I have absolutely zero idea what I'm talking about. I googled what a blockchain is exactly 73 times and each time I understand it for about four minutes before it dissolves from my brain like a sugar cube in hot coffee. The worst part is people have started ASKING ME for advice. I've been recommending coins by vibing with their names. 'Dogecoin just feels right' I said with the confidence of someone who genuinely knows nothing. I'm so sorry to everyone I've influenced financially.", category: 'Confession', mood: 'Anxious' },
  { content: "Love is genuinely the weirdest human phenomenon and I think about this constantly. Like two strangers make eye contact across a room and suddenly one of them is Googling 'is it weird to name our future dog before the second date'. The human brain just decides, completely unilaterally, that this specific person among eight billion is IT. And then we write songs and poems and buy flowers that die in three days to express something so profound that language can barely contain it. I fell in love with someone because of how they laughed at their own jokes before finishing them. That's it. That was enough. The heart really just does whatever it wants and we're all just passengers in this chaotic vessel.", category: 'Love', mood: 'Nostalgic' },
  { content: "I've had this theory for a while that study sessions are 10% studying and 90% convincing yourself to start studying. You organize your desk. Then reorganize. Make tea. The tea must steep for exactly the right amount of time or the neurons won't fire properly. Find the perfect playlist. Realize the playlist is 'too distracting'. Switch to lo-fi. Realize you've been listening to lo-fi for two hours and have written one sentence. The sentence is 'Introduction'. Stare at the sentence. Question your major. Question your life choices. Google 'can dolphins pass exams'. End up on a Wikipedia rabbit hole about marine biology for 90 minutes. Somehow still get a B+ on the exam. The system is broken but it works.", category: 'Study', mood: 'Frustrated' },
  { content: "Had the most profound realization at 3am last Tuesday and I need to share it with the world: nothing actually matters in the most beautiful way possible. Not in a nihilistic doom spiral way, but in a 'the universe is 13.8 billion years old and none of us will be remembered in 200 years so maybe just eat the good cheese today' way. I bought fancy cheese. I ate it at 3am standing over my kitchen sink. It was the best moment of my life. There's a kind of freedom in embracing how cosmically insignificant we are. We're all just tiny specks having tiny experiences on a tiny rock hurtling through a vast indifferent cosmos. So be kind. Eat the cheese. Text someone you love.", category: 'Life', mood: 'Motivated' },
  { content: "I owe an apology to every teacher who ever told me 'you have so much potential'. I now understand that 'potential' is code for 'you're making choices that are physically painful to witness'. At 14 I had potential. At 28 I have a collection of half-finished hobbies, three houseplants (one dead, one dying, one inexplicably thriving), and the audacity to still call myself a morning person despite not waking up before 10am voluntarily since 2019. I started learning guitar in 2020. I can play the first four notes of Wonderwall. That's it. That's the whole story of my potential. My mother believes in me. She has seen the guitar. She's seen me try. She believes anyway. Legend.", category: 'Funny', mood: 'Grateful' },
  { content: "Dream I had last night that I can't stop thinking about: I was in high school but it was also my current job. My history teacher was my boss and kept asking me why I hadn't submitted the quarterly reports which were also homework. I showed up for the exam in pajamas which was somehow fine and professional. Then a dragon appeared but it was also the CEO and everyone acted normal about it. Dragon CEO shook my hand (claw?) and said 'great synergy on the dragon project' and I felt proud even though I had no idea what the dragon project was. Woke up with a weird feeling of accomplishment. My subconscious is creating more structured narratives than my actual life. I'm choosing to see this as inspiring.", category: 'Dream', mood: 'Confused' }
];

const sampleComments = [
  "This is literally my entire life story told in one paragraph omg",
  "The fitted sheet struggle is REAL. I've accepted defeat and just fold it into a rectangle blob.",
  "I felt this in my soul. Sharing with everyone I know.",
  "Are you secretly a therapist? This unlocked something in me.",
  "This made me laugh and then cry and then laugh again. 10/10 experience.",
  "The cat giving career advice is peak 2024 energy honestly",
  "I needed to read this today more than you know. Thank you mysterious stranger.",
  "Same energy as when I confidently explain things I half-understood in a podcast"
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await User.deleteMany({});
  await Thought.deleteMany({});
  await Comment.deleteMany({});
  console.log('Cleared existing data');

  // Create admin
  const admin = await User.create({
    username: 'admin',
    email: 'admin@thoughtdump.com',
    password: 'admin123',
    isAdmin: true
  });
  console.log('Admin created: admin@thoughtdump.com / admin123');

  // Create test users
  const users = [];
  for (let i = 1; i <= 6; i++) {
    const u = await User.create({
      username: `testuser${i}`,
      email: `user${i}@test.com`,
      password: 'test123'
    });
    users.push(u);
  }
  console.log('Test users created (user1@test.com to user6@test.com / test123)');

  // Create thoughts
  const thoughts = [];
  for (let i = 0; i < sampleThoughts.length; i++) {
    const t = await Thought.create({
      ...sampleThoughts[i],
      author: users[i % users.length]._id,
      anonymousName: users[i % users.length].anonymousName,
      likes: users.slice(0, i + 1).map(u => u._id)
    });
    thoughts.push(t);
  }
  console.log(`${thoughts.length} thoughts created`);

  // Create comments
  for (const thought of thoughts.slice(0, 4)) {
    for (let i = 0; i < 3; i++) {
      await Comment.create({
        thought: thought._id,
        author: users[i]._id,
        anonymousName: users[i].anonymousName,
        content: sampleComments[Math.floor(Math.random() * sampleComments.length)],
        likes: i > 0 ? [users[0]._id] : []
      });
    }
  }
  console.log('Comments created');

  console.log('\n✅ Seed complete!');
  console.log('Admin: admin@thoughtdump.com / admin123');
  console.log('Users: user1@test.com to user6@test.com / test123');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
