import bcrypt from "bcryptjs";
import Comment from "./models/Comment.js";
import Event from "./models/Event.js";
import Notice from "./models/Notice.js";
import Registration from "./models/Registration.js";
import User from "./models/User.js";

export async function seedInitialData() {
  // Always ensure the default admin account exists with the configured password
  const adminPasswordHash = await bcrypt.hash("deepak123", 10);
  const adminUser = await User.findOneAndUpdate(
    { email: "admin@kiet.edu" },
    {
      $set: {
        name: "Deepak",
        role: "admin",
        department: "CSE",
        isVerified: true,
        passwordHash: adminPasswordHash,
      },
    },
    { upsert: true, new: true }
  );

  await Promise.all([
    Comment.updateMany(
      { authorEmail: "admin@kiet.edu", authorName: { $ne: adminUser.name } },
      { $set: { authorName: adminUser.name } }
    ),
    Notice.updateMany(
      { authorEmail: "admin@kiet.edu", authorName: { $ne: adminUser.name } },
      { $set: { authorName: adminUser.name } }
    ),
  ]);

  const eventCount = await Event.countDocuments({});
  if (eventCount > 0) return;

  let studentUser = await User.findOne({ email: "hemank@kiet.edu" });
  if (!studentUser) {
    studentUser = await User.create({
      name: "Hemank Sharma",
      email: "hemank@kiet.edu",
      passwordHash: await bcrypt.hash("Student@123", 10),
      role: "student",
      department: "IT",
      isVerified: true,
    });
  }

  const events = await Event.insertMany([
    {
      title: "National Campus Hackathon 2026",
      description:
        "Build impactful software & hardware solutions over 36 hours with mentors from top tech companies. Open to all KIET students across B.Tech, MCA, and MBA. Teams of 2–4 members can pitch across AI, FinTech, EdTech, and Sustainability tracks. Meals, high-speed Wi-Fi, and overnight lab access provided.",
      category: "Hackathons",
      organizer: "Computer Science Society",
      organizerEmail: "admin@kiet.edu",
      venue: "KIET Innovation Center, Block C",
      dateLabel: "Oct 24–26",
      eventDate: "2026-10-24",
      timeLabel: "9:00 AM onwards",
      fee: "Free",
      capacity: 300,
      bannerUrl: "/uploads/hackathon-2026.svg",
      createdBy: adminUser._id,
    },
    {
      title: "Annual Cultural Fest: Symphony 2026",
      description:
        "Three days of music, dance, street theatre, fashion walk, and live band performances at the Main Campus Grounds. Register now to reserve your student entry pass and participate in solo or group cultural competitions.",
      category: "Cultural",
      organizer: "KIET Cultural Council",
      organizerEmail: "admin@kiet.edu",
      venue: "Main Campus Grounds",
      dateLabel: "Nov 05–07",
      eventDate: "2026-11-05",
      timeLabel: "4:00 PM – 10:00 PM",
      fee: "₹100 entry",
      capacity: 800,
      bannerUrl: "/uploads/symphony-fest.svg",
      createdBy: adminUser._id,
    },
    {
      title: "AI & Robotics Hands-on Workshop",
      description:
        "An intensive practical workshop covering ROS2, edge computer vision, and autonomous navigation. Bring your laptop; robotics kits and Raspberry Pi boards will be provided in Tech Lab 3.",
      category: "Workshops",
      organizer: "Robotics & AI Club",
      organizerEmail: "admin@kiet.edu",
      venue: "Tech Lab 3, Block B",
      dateLabel: "Oct 18",
      eventDate: "2026-10-18",
      timeLabel: "10:30 AM – 4:30 PM",
      fee: "Free",
      capacity: 120,
      bannerUrl: "/uploads/ai-robotics.svg",
      createdBy: adminUser._id,
    },
    {
      title: "Inter-College Football Championship",
      description:
        "Cheer for the KIET Hawks or register your department squad for the annual 11-a-side knockout football tournament under floodlights at the KIET Sports Arena.",
      category: "Sports",
      organizer: "KIET Sports Council",
      organizerEmail: "admin@kiet.edu",
      venue: "KIET Sports Arena",
      dateLabel: "Oct 20–22",
      eventDate: "2026-10-20",
      timeLabel: "3:30 PM – 7:30 PM",
      fee: "Free",
      capacity: 250,
      bannerUrl: "/uploads/football-champ.svg",
      createdBy: adminUser._id,
    },
    {
      title: "Cloud Architecture & GenAI Systems Seminar",
      description:
        "Industry keynote on designing scalable microservices, vector search pipelines, and production LLM applications, followed by an interactive career Q&A with KIET alumni engineers.",
      category: "Seminars",
      organizer: "Dept. of Computer Science",
      organizerEmail: "admin@kiet.edu",
      venue: "Auditorium Block A",
      dateLabel: "Oct 29",
      eventDate: "2026-10-29",
      timeLabel: "11:00 AM – 1:30 PM",
      fee: "Free",
      capacity: 400,
      bannerUrl: "/uploads/cloud-seminar.svg",
      createdBy: adminUser._id,
    },
  ]);

  const firstEvent = events[0];

  await Registration.create({
    eventId: firstEvent._id,
    userId: studentUser._id,
    userName: studentUser.name,
    userEmail: studentUser.email,
    department: studentUser.department,
  });

  const c1 = await Comment.create({
    eventId: firstEvent._id,
    userId: studentUser._id,
    authorName: studentUser.name,
    authorEmail: studentUser.email,
    authorRole: "student",
    content: "Can first-year and second-year students form a mixed team for the hackathon?",
  });

  await Comment.create({
    eventId: firstEvent._id,
    userId: adminUser._id,
    authorName: adminUser.name,
    authorEmail: adminUser.email,
    authorRole: "admin",
    content: "Yes! Cross-year and cross-branch teams of 2–4 @kiet.edu students are welcome.",
    parentId: c1._id,
  });

  await Notice.insertMany([
    {
      title: "Hackathon 2026 Team Registration Deadline Extended",
      content:
        "Due to overwhelming response, team registrations for National Campus Hackathon 2026 are open until Oct 22, 11:59 PM.",
      priority: "Urgent",
      isActive: true,
      authorName: adminUser.name,
      authorEmail: adminUser.email,
    },
    {
      title: "Mid-Semester Practical Schedule & Lab Allocation",
      content:
        "Updated practical exam slots for CSE, IT, and ECE 3rd-year batches have been published by the Academic Cell.",
      priority: "Academic",
      isActive: true,
      authorName: adminUser.name,
      authorEmail: adminUser.email,
    },
    {
      title: "Campus Library Extended Hours During Tech Week",
      content:
        "The Central Library will remain open until 11:00 PM on weekdays for students preparing for project demos.",
      priority: "General",
      isActive: true,
      authorName: adminUser.name,
      authorEmail: adminUser.email,
    },
  ]);
}
