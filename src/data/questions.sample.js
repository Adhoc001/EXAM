// Sample bank for trying the app. Replace with your own questions in Firestore later.
//
// Question format (one Firestore document per question, collection "questions"):
// {
//   id:          string   unique, e.g. "saa-secure-001"
//   examCode:    string   must match an exam code in exams.js, e.g. "SAA-C03"
//   domainId:    string   must match a domain id for that exam, e.g. "secure"
//   question:    string
//   choices:     [{ id: "a", text: "..." }, ...]   4–6 choices
//   answer:      ["b"]    choice ids; two or more ids makes it a "choose N" question
//   explanation: string   shown after answering
// }

export const SAMPLE_QUESTIONS = [
  /* ---------------- SAA-C03 · secure ---------------- */
  {
    id: "saa-secure-001",
    examCode: "SAA-C03",
    domainId: "secure",
    question:
      "A company serves images from an S3 bucket through Amazon CloudFront. Users must not be able to fetch the images directly from the S3 bucket URL. What should a solutions architect do?",
    choices: [
      { id: "a", text: "Make the bucket public and restrict access with a Referer header condition." },
      { id: "b", text: "Configure CloudFront origin access control (OAC) and allow only that distribution in the bucket policy." },
      { id: "c", text: "Attach a security group to the S3 bucket that allows only CloudFront IP ranges." },
      { id: "d", text: "Generate presigned URLs for every object and store them in the application." },
    ],
    answer: ["b"],
    explanation:
      "OAC lets CloudFront sign requests to S3, and the bucket policy can allow only that distribution, so direct S3 access is denied. S3 buckets do not have security groups, and Referer headers are easy to spoof.",
  },
  {
    id: "saa-secure-002",
    examCode: "SAA-C03",
    domainId: "secure",
    question:
      "An application on Amazon EC2 needs to read and write items in a DynamoDB table. What is the most secure way to give the application credentials?",
    choices: [
      { id: "a", text: "Store an IAM user's access keys in the application configuration file." },
      { id: "b", text: "Pass the root user's access keys as environment variables." },
      { id: "c", text: "Attach an IAM role with the required DynamoDB permissions to the instance." },
      { id: "d", text: "Embed the access keys in the AMI used to launch the instance." },
    ],
    answer: ["c"],
    explanation:
      "An IAM role attached through an instance profile provides temporary credentials that rotate automatically. Long-lived access keys stored on the instance can leak and must be rotated manually.",
  },
  {
    id: "saa-secure-003",
    examCode: "SAA-C03",
    domainId: "secure",
    question:
      "A company has an unencrypted Amazon RDS for MySQL DB instance. Compliance now requires encryption at rest. What should the company do?",
    choices: [
      { id: "a", text: "Modify the DB instance and turn on encryption." },
      { id: "b", text: "Take a snapshot, copy it with encryption enabled, and restore a new DB instance from the encrypted copy." },
      { id: "c", text: "Create an encrypted read replica and promote it." },
      { id: "d", text: "Enable SSL connections to the DB instance." },
    ],
    answer: ["b"],
    explanation:
      "You cannot turn on encryption for an existing unencrypted RDS instance, and you cannot create an encrypted read replica from an unencrypted instance. Copying a snapshot with encryption and restoring from it is the supported path. SSL protects data in transit, not at rest.",
  },
  {
    id: "saa-secure-004",
    examCode: "SAA-C03",
    domainId: "secure",
    question:
      "A web application behind an Application Load Balancer is receiving SQL injection and cross-site scripting attempts. Which service should be used to block these requests?",
    choices: [
      { id: "a", text: "AWS Shield Standard" },
      { id: "b", text: "Amazon GuardDuty" },
      { id: "c", text: "AWS WAF" },
      { id: "d", text: "Amazon Inspector" },
    ],
    answer: ["c"],
    explanation:
      "AWS WAF inspects HTTP requests and has managed rules for SQL injection and XSS. Shield protects against DDoS, GuardDuty detects threats but does not block requests, and Inspector scans workloads for vulnerabilities.",
  },

  /* ---------------- SAA-C03 · resilient ---------------- */
  {
    id: "saa-resilient-001",
    examCode: "SAA-C03",
    domainId: "resilient",
    question:
      "A production Amazon RDS database must fail over automatically if its Availability Zone becomes unavailable. What should be configured?",
    choices: [
      { id: "a", text: "A read replica in another Availability Zone" },
      { id: "b", text: "A Multi-AZ deployment" },
      { id: "c", text: "Automated backups with a 35-day retention period" },
      { id: "d", text: "A larger DB instance class" },
    ],
    answer: ["b"],
    explanation:
      "Multi-AZ keeps a synchronous standby in another AZ and fails over automatically. Read replicas are asynchronous and must be promoted manually; backups require a restore.",
  },
  {
    id: "saa-resilient-002",
    examCode: "SAA-C03",
    domainId: "resilient",
    question:
      "During sales events, an order-processing tier cannot keep up with incoming orders from the web tier, and some orders are lost. How should the architecture be changed so no orders are lost?",
    choices: [
      { id: "a", text: "Put an Amazon SQS queue between the web tier and the processing tier." },
      { id: "b", text: "Increase the instance size of the web tier." },
      { id: "c", text: "Send orders through Amazon SNS directly to the processing instances." },
      { id: "d", text: "Store orders in instance store volumes until processing catches up." },
    ],
    answer: ["a"],
    explanation:
      "An SQS queue durably buffers messages so the processing tier can work through them at its own pace and scale on queue depth. SNS pushes messages without buffering, and instance store data is lost when an instance stops.",
  },
  {
    id: "saa-resilient-003",
    examCode: "SAA-C03",
    domainId: "resilient",
    question:
      "A stateless web application runs on a single EC2 instance. Which two changes make it highly available? (Choose two.)",
    choices: [
      { id: "a", text: "Place an Application Load Balancer in front of the instances, across multiple Availability Zones." },
      { id: "b", text: "Use an Auto Scaling group that spans multiple Availability Zones." },
      { id: "c", text: "Move the instance into a cluster placement group." },
      { id: "d", text: "Attach an Elastic IP address to the instance." },
      { id: "e", text: "Change to a larger instance type." },
    ],
    answer: ["a", "b"],
    explanation:
      "Spreading instances across AZs with an Auto Scaling group, behind a load balancer, removes the single point of failure. A cluster placement group puts instances close together, which reduces availability, and a bigger instance or Elastic IP is still one instance.",
  },
  {
    id: "saa-resilient-004",
    examCode: "SAA-C03",
    domainId: "resilient",
    question:
      "A company runs its application in us-east-1 with a standby copy in us-west-2. Traffic should go to us-west-2 only when the primary is unhealthy. Which Route 53 routing policy should be used?",
    choices: [
      { id: "a", text: "Weighted routing" },
      { id: "b", text: "Latency-based routing" },
      { id: "c", text: "Failover routing with health checks" },
      { id: "d", text: "Simple routing" },
    ],
    answer: ["c"],
    explanation:
      "Failover routing sends traffic to the primary record while its health check passes and to the secondary when it fails. Weighted and latency routing send traffic to both Regions during normal operation.",
  },

  /* ---------------- SAA-C03 · performant ---------------- */
  {
    id: "saa-performant-001",
    examCode: "SAA-C03",
    domainId: "performant",
    question:
      "A read-heavy application repeatedly runs the same queries against an Amazon RDS database, and response times are high. What is the most effective way to reduce read latency?",
    choices: [
      { id: "a", text: "Add an Amazon ElastiCache cluster to cache query results." },
      { id: "b", text: "Enable Multi-AZ on the database." },
      { id: "c", text: "Move the database to a larger storage volume." },
      { id: "d", text: "Turn on automated backups." },
    ],
    answer: ["a"],
    explanation:
      "Caching repeated query results in ElastiCache serves reads from memory and takes load off the database. Multi-AZ improves availability, not read performance, because the standby does not serve reads.",
  },
  {
    id: "saa-performant-002",
    examCode: "SAA-C03",
    domainId: "performant",
    question:
      "Users around the world download static assets from an S3 bucket in a single Region and report slow load times. What should be done?",
    choices: [
      { id: "a", text: "Enable S3 Transfer Acceleration for downloads." },
      { id: "b", text: "Serve the assets through an Amazon CloudFront distribution." },
      { id: "c", text: "Move the bucket to the Region with the most users." },
      { id: "d", text: "Use S3 One Zone-IA storage." },
    ],
    answer: ["b"],
    explanation:
      "CloudFront caches content at edge locations close to users. Transfer Acceleration is mainly for speeding up uploads to S3, and moving the bucket helps only one group of users.",
  },
  {
    id: "saa-performant-003",
    examCode: "SAA-C03",
    domainId: "performant",
    question:
      "Several Linux EC2 instances in different Availability Zones need to read and write the same files at the same time. Which storage service should be used?",
    choices: [
      { id: "a", text: "Amazon EBS General Purpose SSD volume" },
      { id: "b", text: "Instance store volumes" },
      { id: "c", text: "Amazon EFS" },
      { id: "d", text: "Amazon S3 Glacier Flexible Retrieval" },
    ],
    answer: ["c"],
    explanation:
      "Amazon EFS is a shared NFS file system that many instances across AZs can mount at once. EBS volumes live in one AZ and generally attach to one instance.",
  },
  {
    id: "saa-performant-004",
    examCode: "SAA-C03",
    domainId: "performant",
    question:
      "A database on EC2 needs consistently high IOPS with low latency on persistent block storage. Which EBS volume type fits best?",
    choices: [
      { id: "a", text: "Throughput Optimized HDD (st1)" },
      { id: "b", text: "Cold HDD (sc1)" },
      { id: "c", text: "Provisioned IOPS SSD (io2)" },
      { id: "d", text: "Magnetic (standard)" },
    ],
    answer: ["c"],
    explanation:
      "Provisioned IOPS SSD volumes are built for I/O-intensive databases that need consistent IOPS. The HDD types are optimized for throughput on large sequential workloads, not random IOPS.",
  },

  /* ---------------- SAA-C03 · cost ---------------- */
  {
    id: "saa-cost-001",
    examCode: "SAA-C03",
    domainId: "cost",
    question:
      "A workload runs 24/7 on EC2 and will keep running for at least three years. Which purchasing option gives the lowest cost?",
    choices: [
      { id: "a", text: "On-Demand Instances" },
      { id: "b", text: "Spot Instances" },
      { id: "c", text: "A 3-year Savings Plan" },
      { id: "d", text: "Dedicated Hosts on demand" },
    ],
    answer: ["c"],
    explanation:
      "A 3-year commitment through Savings Plans (or Reserved Instances) gives the biggest discount for steady usage. Spot is cheaper per hour but can be interrupted, which doesn't suit an always-on workload.",
  },
  {
    id: "saa-cost-002",
    examCode: "SAA-C03",
    domainId: "cost",
    question:
      "A nightly batch job is fault tolerant and can be restarted if interrupted. Which EC2 purchasing option is most cost-effective?",
    choices: [
      { id: "a", text: "Spot Instances" },
      { id: "b", text: "On-Demand Instances" },
      { id: "c", text: "Reserved Instances with all upfront payment" },
      { id: "d", text: "Dedicated Instances" },
    ],
    answer: ["a"],
    explanation:
      "Spot Instances offer large discounts in exchange for possible interruption, which a restartable batch job can tolerate.",
  },
  {
    id: "saa-cost-003",
    examCode: "SAA-C03",
    domainId: "cost",
    question:
      "A company stores data in S3 but doesn't know how often each object will be accessed, and the pattern changes over time. Which storage class minimizes cost without retrieval delays?",
    choices: [
      { id: "a", text: "S3 Standard" },
      { id: "b", text: "S3 Intelligent-Tiering" },
      { id: "c", text: "S3 Glacier Deep Archive" },
      { id: "d", text: "S3 One Zone-IA" },
    ],
    answer: ["b"],
    explanation:
      "Intelligent-Tiering moves objects between access tiers automatically based on usage, with no retrieval fees for its frequent and infrequent tiers. Deep Archive takes hours to retrieve, and One Zone-IA charges per retrieval and stores data in a single AZ.",
  },
  {
    id: "saa-cost-004",
    examCode: "SAA-C03",
    domainId: "cost",
    question:
      "EC2 instances in private subnets send large amounts of data to Amazon S3 through a NAT gateway, and NAT data processing charges are high. How can these charges be reduced?",
    choices: [
      { id: "a", text: "Replace the NAT gateway with a NAT instance." },
      { id: "b", text: "Add a gateway VPC endpoint for S3 and update the route tables." },
      { id: "c", text: "Move the instances to public subnets." },
      { id: "d", text: "Enable S3 Transfer Acceleration." },
    ],
    answer: ["b"],
    explanation:
      "A gateway VPC endpoint routes S3 traffic privately at no extra charge, bypassing the NAT gateway. Moving instances to public subnets weakens security.",
  },

  /* ---------------- CLF-C02 ---------------- */
  {
    id: "clf-concepts-001",
    examCode: "CLF-C02",
    domainId: "concepts",
    question: "Which benefit of the AWS Cloud lets a company pay only for the computing resources it uses?",
    choices: [
      { id: "a", text: "Trade fixed expense for variable expense" },
      { id: "b", text: "Go global in minutes" },
      { id: "c", text: "Increase speed and agility" },
      { id: "d", text: "Benefit from massive economies of scale" },
    ],
    answer: ["a"],
    explanation:
      "Instead of buying data centers and servers up front (fixed expense), you pay for what you consume (variable expense).",
  },
  {
    id: "clf-security-001",
    examCode: "CLF-C02",
    domainId: "security",
    question: "Under the shared responsibility model, which task is the customer's responsibility for Amazon EC2?",
    choices: [
      { id: "a", text: "Patching the guest operating system" },
      { id: "b", text: "Maintaining the physical hosts" },
      { id: "c", text: "Securing the data center facilities" },
      { id: "d", text: "Patching the hypervisor" },
    ],
    answer: ["a"],
    explanation:
      "AWS is responsible for security of the cloud (facilities, hardware, hypervisor). Customers are responsible for security in the cloud, including the guest OS on EC2.",
  },
  {
    id: "clf-security-002",
    examCode: "CLF-C02",
    domainId: "security",
    question: "Which service records API calls made in an AWS account for auditing?",
    choices: [
      { id: "a", text: "Amazon CloudWatch" },
      { id: "b", text: "AWS CloudTrail" },
      { id: "c", text: "AWS Config" },
      { id: "d", text: "AWS Trusted Advisor" },
    ],
    answer: ["b"],
    explanation:
      "CloudTrail logs who made which API call, when, and from where. CloudWatch collects metrics and logs, and Config records resource configuration changes.",
  },
  {
    id: "clf-tech-001",
    examCode: "CLF-C02",
    domainId: "tech",
    question: "Which AWS service provides DNS?",
    choices: [
      { id: "a", text: "Amazon CloudFront" },
      { id: "b", text: "Amazon Route 53" },
      { id: "c", text: "AWS Direct Connect" },
      { id: "d", text: "Amazon VPC" },
    ],
    answer: ["b"],
    explanation: "Route 53 is AWS's DNS service, including domain registration and health checks.",
  },
  {
    id: "clf-billing-001",
    examCode: "CLF-C02",
    domainId: "billing",
    question: "Which tool should a company use to estimate the monthly cost of an architecture before building it?",
    choices: [
      { id: "a", text: "AWS Cost Explorer" },
      { id: "b", text: "AWS Budgets" },
      { id: "c", text: "AWS Pricing Calculator" },
      { id: "d", text: "AWS Cost and Usage Report" },
    ],
    answer: ["c"],
    explanation:
      "Pricing Calculator estimates costs for resources you haven't deployed yet. Cost Explorer, Budgets, and the Cost and Usage Report work with actual spending.",
  },
];
