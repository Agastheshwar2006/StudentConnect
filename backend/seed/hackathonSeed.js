const Hackathon = require('../models/Hackathon');

const sampleHackathons = [
  {
    title: "HackTech 2026 - AI Innovation Challenge",
    description: "Join 500+ developers in building cutting-edge AI solutions. This 48-hour hackathon focuses on leveraging artificial intelligence to solve real-world problems in healthcare, education, and sustainability. Mentorship from industry leaders, exciting prizes, and networking opportunities await!",
    organizer: "TechCorp India",
    organizerType: "company",
    location: {
      city: "Bangalore",
      state: "Karnataka",
      country: "India",
      venue: "Bangalore International Exhibition Centre",
      isOnline: false
    },
    startDate: new Date('2026-06-15'),
    endDate: new Date('2026-06-17'),
    registrationDeadline: new Date('2026-06-10'),
    maxParticipants: 500,
    prizePool: "₹10,00,000",
    tags: ["AI", "Machine Learning", "Healthcare", "Sustainability"],
    website: "https://hacktech2026.example.com",
    imageUrl: ""
  },
  {
    title: "WebDev Wizards - Full Stack Challenge",
    description: "A weekend hackathon for web development enthusiasts! Build a full-stack web application using any framework. Focus areas include e-commerce, social impact, and developer tools. Great prizes and recruitment opportunities from top companies.",
    organizer: "IIT Delhi",
    organizerType: "college",
    location: {
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      venue: "IIT Delhi Campus, Lecture Hall Complex",
      isOnline: false
    },
    startDate: new Date('2026-07-01'),
    endDate: new Date('2026-07-03'),
    registrationDeadline: new Date('2026-06-25'),
    maxParticipants: 300,
    prizePool: "₹5,00,000",
    tags: ["Web Development", "Full Stack", "React", "Node.js"],
    website: "https://webdevwizards.example.com",
    imageUrl: ""
  },
  {
    title: "Blockchain Buildathon",
    description: "Explore the world of decentralized applications! Build DApps, smart contracts, and Web3 solutions. Open to all skill levels with dedicated beginner tracks and expert mentors.",
    organizer: "CryptoHub Community",
    organizerType: "community",
    location: {
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      venue: "NSCI Dome, Worli",
      isOnline: false
    },
    startDate: new Date('2026-07-20'),
    endDate: new Date('2026-07-22'),
    registrationDeadline: new Date('2026-07-15'),
    maxParticipants: 400,
    prizePool: "₹8,00,000 + NFT Awards",
    tags: ["Blockchain", "Web3", "Smart Contracts", "DeFi"],
    website: "https://blockchainbuild.example.com",
    imageUrl: ""
  },
  {
    title: "Global Code Sprint - Online Edition",
    description: "A 24-hour online hackathon connecting developers from around the world. Work in teams of 2-4 to build innovative solutions. Categories include FinTech, EdTech, HealthTech, and Climate Tech.",
    organizer: "Google Developer Groups",
    organizerType: "company",
    location: {
      city: "Online",
      state: "",
      country: "Global",
      venue: "Virtual - Discord & Gather.town",
      isOnline: true
    },
    startDate: new Date('2026-06-28'),
    endDate: new Date('2026-06-29'),
    registrationDeadline: new Date('2026-06-26'),
    maxParticipants: 0,
    prizePool: "$10,000",
    tags: ["FinTech", "EdTech", "HealthTech", "Climate"],
    website: "https://globalcodesprint.example.com",
    imageUrl: ""
  },
  {
    title: "CyberSec CTF Championship",
    description: "Test your cybersecurity skills in this Capture The Flag competition! Challenges range from cryptography and reverse engineering to web exploitation and forensics. Perfect for aspiring security professionals.",
    organizer: "NIT Trichy",
    organizerType: "college",
    location: {
      city: "Tiruchirappalli",
      state: "Tamil Nadu",
      country: "India",
      venue: "NIT Trichy, Orion Block",
      isOnline: false
    },
    startDate: new Date('2026-08-10'),
    endDate: new Date('2026-08-11'),
    registrationDeadline: new Date('2026-08-05'),
    maxParticipants: 200,
    prizePool: "₹3,00,000",
    tags: ["Cybersecurity", "CTF", "Hacking", "Forensics"],
    website: "https://cybersecctf.example.com",
    imageUrl: ""
  },
  {
    title: "Mobile App Innovation Sprint",
    description: "Design and build a mobile application in 36 hours! Focus on creating impactful apps for accessibility, local businesses, or social good. Open to both Android and iOS developers.",
    organizer: "Flipkart",
    organizerType: "company",
    location: {
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      venue: "T-Hub, IIIT Hyderabad Campus",
      isOnline: false
    },
    startDate: new Date('2026-08-22'),
    endDate: new Date('2026-08-24'),
    registrationDeadline: new Date('2026-08-18'),
    maxParticipants: 250,
    prizePool: "₹7,50,000",
    tags: ["Mobile", "Android", "iOS", "Flutter", "React Native"],
    website: "https://mobileappsprint.example.com",
    imageUrl: ""
  },
  {
    title: "Data Science Datathon",
    description: "Compete in real-world data challenges! Work with large datasets from partner companies to derive insights, build predictive models, and create visualizations. Industry mentors will guide teams throughout the event.",
    organizer: "Microsoft Research",
    organizerType: "company",
    location: {
      city: "Pune",
      state: "Maharashtra",
      country: "India",
      venue: "Microsoft IDC Campus, Farimagsgade",
      isOnline: false
    },
    startDate: new Date('2026-09-05'),
    endDate: new Date('2026-09-07'),
    registrationDeadline: new Date('2026-08-30'),
    maxParticipants: 350,
    prizePool: "₹12,00,000",
    tags: ["Data Science", "Machine Learning", "Analytics", "Python"],
    website: "https://datathon2026.example.com",
    imageUrl: ""
  },
  {
    title: "Open Source Contribution Fest",
    description: "Join the open source movement! This 3-day event focuses on contributing to popular open-source projects. Experienced maintainers will help you make your first (or hundredth) contribution. Great for building your portfolio.",
    organizer: "FOSS United",
    organizerType: "community",
    location: {
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      venue: "IIT Madras Research Park",
      isOnline: false
    },
    startDate: new Date('2026-09-20'),
    endDate: new Date('2026-09-22'),
    registrationDeadline: new Date('2026-09-15'),
    maxParticipants: 150,
    prizePool: "Swag + Mentorship",
    tags: ["Open Source", "Git", "Linux", "Community"],
    website: "https://fosscontrib.example.com",
    imageUrl: ""
  }
];

const seedHackathons = async () => {
  try {
    const count = await Hackathon.countDocuments();
    if (count === 0) {
      await Hackathon.insertMany(sampleHackathons);
      console.log('✅ Sample hackathons seeded successfully');
    } else {
      console.log('ℹ️  Hackathons already exist, skipping seed');
    }
  } catch (error) {
    console.error('❌ Error seeding hackathons:', error);
  }
};

module.exports = seedHackathons;
