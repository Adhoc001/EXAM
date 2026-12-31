// Domain weights follow the AWS exam guide for SOA-C03.
// Re-check them against aws.amazon.com/certification before relying on them.

export const EXAM = {
  code: "SOA-C03",
  name: "CloudOps Engineer – Associate",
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
