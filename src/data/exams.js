// Exam details and domain weights, from the AWS exam guides.
// Re-check them against aws.amazon.com/certification before relying on them.
// `questionsFile` is the question bank for that exam, in src/data/.

const SOA = {
  code: "SOA-C03",
  name: "CloudOps Engineer – Associate",
  questionsFile: "questions-soa-c03.json",
  questions: 65,
  minutes: 130,
  passScore: 720,
  domains: [
    { id: "monitoring", name: "Monitoring, logging, analysis, remediation, and performance optimization", short: "Monitoring and performance", weight: 22 },
    { id: "reliability", name: "Reliability and business continuity", short: "Reliability", weight: 22 },
    { id: "deployment", name: "Deployment, provisioning, and automation", short: "Deployment and automation", weight: 22 },
    { id: "security", name: "Security and compliance", short: "Security", weight: 16 },
    { id: "networking", name: "Networking and content delivery", short: "Networking", weight: 18 },
  ],
};

const AIF = {
  code: "AIF-C01",
  name: "AI Practitioner",
  questionsFile: "questions-aif-c01.json",
  questions: 65,
  minutes: 90,
  passScore: 700,
  domains: [
    { id: "ai-ml", name: "Fundamentals of AI and ML", short: "AI and ML fundamentals", weight: 20 },
    { id: "genai", name: "Fundamentals of generative AI", short: "Generative AI", weight: 24 },
    { id: "fm-apps", name: "Applications of foundation models", short: "Foundation models", weight: 28 },
    { id: "responsible-ai", name: "Guidelines for responsible AI", short: "Responsible AI", weight: 14 },
    { id: "security-gov", name: "Security, compliance, and governance for AI solutions", short: "Security and governance", weight: 14 },
  ],
};

const CLF = {
  code: "CLF-C02",
  name: "Cloud Practitioner",
  questionsFile: "questions-clf-c02.json",
  questions: 65,
  minutes: 90,
  passScore: 700,
  domains: [
    { id: "cloud-concepts", name: "Cloud concepts", short: "Cloud concepts", weight: 24 },
    { id: "security", name: "Security and compliance", short: "Security and compliance", weight: 30 },
    { id: "technology", name: "Cloud technology and services", short: "Technology and services", weight: 34 },
    { id: "billing", name: "Billing, pricing, and support", short: "Billing and support", weight: 12 },
  ],
};

/** In tab order. The first one is the default. */
export const EXAMS = [SOA, AIF, CLF];
