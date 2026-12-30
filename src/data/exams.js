// Domain weights follow the published AWS exam guides.
// Re-check them against aws.amazon.com/certification before relying on them.

export const EXAMS = [
  {
    code: "SAA-C03",
    name: "Solutions Architect – Associate",
    level: "Associate",
    questions: 65,
    minutes: 130,
    passScore: 720,
    domains: [
      { id: "secure", name: "Design secure architectures", weight: 30 },
      { id: "resilient", name: "Design resilient architectures", weight: 26 },
      { id: "performant", name: "Design high-performing architectures", weight: 24 },
      { id: "cost", name: "Design cost-optimized architectures", weight: 20 },
    ],
  },
  {
    code: "CLF-C02",
    name: "Cloud Practitioner",
    level: "Foundational",
    questions: 65,
    minutes: 90,
    passScore: 700,
    domains: [
      { id: "concepts", name: "Cloud concepts", weight: 24 },
      { id: "security", name: "Security and compliance", weight: 30 },
      { id: "tech", name: "Cloud technology and services", weight: 34 },
      { id: "billing", name: "Billing, pricing, and support", weight: 12 },
    ],
  },
  {
    code: "DVA-C02",
    name: "Developer – Associate",
    level: "Associate",
    questions: 65,
    minutes: 130,
    passScore: 720,
    domains: [
      { id: "develop", name: "Development with AWS services", weight: 32 },
      { id: "security", name: "Security", weight: 26 },
      { id: "deploy", name: "Deployment", weight: 24 },
      { id: "troubleshoot", name: "Troubleshooting and optimization", weight: 18 },
    ],
  },
  {
    code: "AIF-C01",
    name: "AI Practitioner",
    level: "Foundational",
    questions: 65,
    minutes: 90,
    passScore: 700,
    domains: [
      { id: "ml", name: "Fundamentals of AI and ML", weight: 20 },
      { id: "genai", name: "Fundamentals of generative AI", weight: 24 },
      { id: "fm", name: "Applications of foundation models", weight: 28 },
      { id: "responsible", name: "Guidelines for responsible AI", weight: 14 },
      { id: "governance", name: "Security, compliance, and governance for AI", weight: 14 },
    ],
  },
];

export const examByCode = (code) => EXAMS.find((e) => e.code === code) ?? EXAMS[0];
