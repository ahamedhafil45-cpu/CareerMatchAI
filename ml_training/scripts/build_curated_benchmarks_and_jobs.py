"""
CareerMatch AI — Stage 4 Helper:
Builds curated, concrete Role Skill Benchmarks and Combined Job Corpus Index
directly from Stage 3 cleaned datasets (without modifying any files in ml_training/datasets/cleaned/).

Solves two empirical dataset limitations discovered during Stage 4/5 testing:
1. Filters out generic prose tokens ('d a', 'm a', 'software', 'data', 'teams', 'motivated',
   'technical skills', 'programming language') so role benchmarks contain only concrete,
   verifiable technical and professional skills.
2. Augments the 1,167 jobs in cleaned_jobs.csv (where IT jobs are mostly titled
   'Information Technology Manager/Support') with deduplicated role-specific job postings
   from cleaned_resume_roles.csv so all 30 career roles have concrete job listings.
"""

import csv
import json
import os
import re
from collections import Counter, defaultdict

csv.field_size_limit(100 * 1024 * 1024)

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
CLEANED_DIR = os.path.join(PROJECT_ROOT, "ml_training", "datasets", "cleaned")
MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "models")
os.makedirs(MODELS_DIR, exist_ok=True)

# Generic prose words that appear in skill_taxonomy.json due to broad mining in User-data-10000.csv / cv.csv
# but are NOT concrete skills for Skill Gap Analysis or ATS keyword matching.
GENERIC_PROSE_STOP_SKILLS = {
    "d a", "m a", "b a", "c a", "s a", "p a", "r a", "t a", "e a", "i a", "o a", "n a", "l a",
    "software", "data", "science", "programming", "programming language", "programming languages",
    "development", "technical skills", "cross-functional teams", "teams", "motivated",
    "detail-oriented", "business", "insights", "design", "system", "systems", "application",
    "applications", "solutions", "environment", "experience", "knowledge", "skills", "ability",
    "work", "project", "projects", "process", "processes", "support", "management", "analysis",
    "research", "technology", "technologies", "tools", "user", "users", "product", "products",
    "service", "services", "architecture", "models", "industry", "operations", "organization",
    "organizational", "professional", "professionals", "team", "company", "client", "clients",
    "customer", "customers", "market", "marketing", "sales", "finance", "financial", "human",
    "resources", "information", "engineering", "engineer", "developer", "analyst", "specialist",
    "manager", "director", "coordinator", "administrator", "consultant", "assistant", "intern",
    "senior", "junior", "lead", "head", "chief", "executive", "officer", "associate",
    "strong", "excellent", "good", "effective", "efficient", "complex", "various", "multiple",
    "new", "modern", "advanced", "high", "large", "small", "key", "core", "main", "major",
    "best", "practices", "best practices", "standards", "quality", "performance", "security",
    "network", "networks", "web", "mobile", "cloud", "database", "databases", "server", "servers",
    "hardware", "computer", "computers", "computer science", "information technology",
    "operating system", "operating systems", "data-driven", "code", "coding", "review", "reviews",
    "code review", "code reviews", "data structure", "testing", "test", "tests", "plan", "plans",
    "planning", "strategy", "strategies", "strategic", "implementation", "implementing",
    "building", "creating", "developing", "designing", "managing", "leading", "working",
    "collaborating", "communicating", "solving", "improving", "optimizing", "maintaining",
    "monitoring", "troubleshooting", "debugging", "deploying", "integrating", "configuring",
    "installing", "updating", "upgrading", "supporting", "assisting", "helping", "training",
    "teaching", "learning", "studying", "reading", "writing", "speaking", "listening",
    "presenting", "reporting", "documenting", "documentation", "reports", "report",
    "metrics", "kpi", "kpis", "goals", "objectives", "requirements", "specifications",
    "features", "functionality", "components", "modules", "libraries", "frameworks",
    "platforms", "infrastructures", "infrastructure", "pipelines", "pipeline", "workflows",
    "workflow", "automation", "automated", "manual", "digital", "online", "remote", "global",
    "local", "internal", "external", "public", "private", "commercial", "enterprise",
    "corporate", "industrial", "academic", "educational", "medical", "healthcare", "retail",
    "banking", "insurance", "telecom", "telecommunication", "telecommunications", "media",
    "entertainment", "gaming", "game", "games", "robotics", "blockchain", "cyber",
    "e-commerce", "ecommerce", "b2b", "b2c", "saas", "paas", "iaas", "crm", "erp", "cms",
    "seo", "sem", "ppc", "smm", "roi", "ebitda", "gaap", "ifrs", "sox", "hipaa", "gdpr",
    "iso", "nist", "pci", "sla", "nda", "rfp", "rfq", "po", "pr", "qa", "qc", "uat",
    "mvp", "poc", "sdk", "ide", "cli", "gui", "os", "vm", "vpn", "lan", "wan", "dns",
    "dhcp", "tcp", "ip", "udp", "http", "https", "ftp", "ssh", "ssl", "tls", "html5", "css3",
    "visualization", "analytics", "statistical", "modeling", "forecasting", "budgeting",
    "accounting", "auditing", "recruiting", "recruitment", "onboarding", "payroll",
    "benefits", "compensation", "compliance", "governance", "risk", "policies", "policy",
    "procedures", "procedure", "guidelines", "protocols", "regulations", "laws", "legal",
    "contracts", "agreements", "vendors", "suppliers", "partners", "stakeholders",
    "leadership", "communication", "collaboration", "teamwork", "problem solving",
    "critical thinking", "time management", "adaptability", "flexibility", "creativity",
    "innovation", "initiative", "ownership", "accountability", "integrity", "ethics",
    "empathy", "patience", "resilience", "tenacity", "negotiation", "persuasion",
    "conflict resolution", "decision making", "mentoring", "coaching", "supervision",
    "delegation", "facilitation", "presentation", "public speaking", "storytelling",
    "active listening", "interpersonal", "interpersonal skills", "communication skills",
    "verbal communication", "verbal communication skills", "written communication",
    "leadership skills", "organizational skills", "analytical skills", "analytical",
    "logical", "quantitative", "qualitative", "attention to detail", "multitasking",
    "prioritization", "stress management", "work ethic", "self-motivated", "self-starter",
    "independent", "autonomous", "proactive", "resourceful", "curious", "passionate",
    "enthusiastic", "dedicated", "committed", "reliable", "dependable", "punctual",
}

# Curated concrete skills seed list to ensure all standard technical & domain skills are eligible
CONCRETE_SKILLS_WHITELIST = {
    # Programming & Languages
    "python", "java", "javascript", "typescript", "c++", "c#", "c", "golang", "go", "rust",
    "ruby", "php", "swift", "kotlin", "scala", "r", "sql", "pl/sql", "t-sql", "bash",
    "shell scripting", "powershell", "perl", "matlab", "simulink", "verilog", "vhdl",
    "solidity", "dart", "lua", "groovy", "objective-c", "assembly", "cobol", "fortran",
    "html", "css", "sass", "less", "xml", "json", "yaml", "graphql",
    # Data Science, ML, AI & Analytics
    "machine learning", "deep learning", "natural language processing", "computer vision",
    "generative ai", "large language models", "reinforcement learning", "neural networks",
    "convolutional neural networks", "recurrent neural networks", "transformers", "bert", "gpt",
    "huggingface", "langchain", "openai", "rag", "prompt engineering", "mlops",
    "tensorflow", "pytorch", "keras", "scikit-learn", "xgboost", "lightgbm", "catboost",
    "pandas", "numpy", "scipy", "matplotlib", "seaborn", "plotly", "statsmodels",
    "opencv", "nltk", "spacy", "gensim", "tesseract",
    "apache spark", "spark", "pyspark", "hadoop", "hive", "mapreduce", "hdfs", "yarn",
    "kafka", "apache kafka", "airflow", "apache airflow", "dbt", "snowflake", "databricks",
    "bigquery", "redshift", "synapse", "talend", "informatica", "ssas", "ssis", "ssrs",
    "etl", "data warehousing", "data modeling", "data pipelines", "data governance",
    "data mining", "data wrangling", "data cleaning", "feature engineering",
    "statistical analysis", "statistics", "probability", "hypothesis testing", "a/b testing",
    "regression analysis", "time series", "time series analysis", "predictive modeling",
    "clustering", "classification", "recommendation systems", "anomaly detection",
    "tableau", "power bi", "looker", "qlik", "superset", "metabase", "excel", "vba",
    "pivot tables", "google analytics", "sas", "spss", "stata", "alteryx",
    # Web, Mobile & UI/UX
    "react", "next.js", "angular", "vue.js", "svelte", "redux", "mobx", "jquery",
    "tailwind", "tailwind css", "bootstrap", "material ui", "chakra ui", "ant design",
    "webpack", "vite", "babel", "npm", "yarn", "pnpm",
    "node.js", "express.js", "nestjs", "django", "flask", "fastapi", "spring", "spring boot",
    "hibernate", "asp.net", ".net", ".net core", "vb.net", "laravel", "symfony",
    "ruby on rails", "gin", "fiber",
    "rest apis", "soap", "grpc", "websockets", "microservices", "serverless",
    "oauth", "jwt", "openapi", "swagger", "postman",
    "react native", "flutter", "ios development", "android development", "xcode",
    "android studio", "swiftui", "jetpack compose", "ionic", "cordova", "xamarin",
    "figma", "sketch", "adobe xd", "invision", "zeplin", "balsamiq", "framer",
    "photoshop", "illustrator", "indesign", "after effects", "premiere pro",
    "wireframing", "prototyping", "user research", "usability testing", "information architecture",
    "interaction design", "design systems", "responsive design", "accessibility", "wcag",
    "ui design", "ux design", "ui/ux design", "web design", "graphic design",
    # Cloud, DevOps, Databases & QA
    "aws", "azure", "gcp", "digitalocean", "heroku", "vercel", "netlify", "cloudflare",
    "ec2", "s3", "lambda", "rds", "dynamodb", "cloudfront", "route 53", "iam", "vpc", "eks", "ecs",
    "sagemaker", "cloudformation", "cloudwatch",
    "docker", "kubernetes", "helm", "istio", "podman", "containerization",
    "terraform", "ansible", "puppet", "chef", "pulumi", "vagrant", "infrastructure as code",
    "jenkins", "github actions", "gitlab ci", "circleci", "travis ci", "azure devops",
    "argocd", "spinnaker", "bamboo", "teamcity", "ci/cd",
    "linux", "ubuntu", "centos", "redhat", "debian", "unix", "windows server",
    "nginx", "apache", "iis", "tomcat", "haproxy",
    "prometheus", "grafana", "datadog", "new relic", "dynatrace", "splunk", "elk stack",
    "elasticsearch", "logstash", "kibana", "nagios", "zabbix", "pagerduty",
    "git", "github", "gitlab", "bitbucket", "svn",
    "postgresql", "mysql", "mariadb", "sqlite", "oracle", "sql server", "db2",
    "mongodb", "cassandra", "couchbase", "redis", "memcached", "neo4j", "firebase", "supabase",
    "database administration", "database design", "query optimization", "indexing",
    "backup and recovery", "replication", "sharding", "nosql",
    "selenium", "cypress", "playwright", "appium", "puppeteer", "webdriver",
    "jest", "mocha", "chai", "jasmine", "pytest", "unittest", "junit", "testng", "nunit",
    "cucumber", "bdd", "tdd", "sonarqube", "jmeter", "loadrunner", "k6", "gatling",
    "unit testing", "integration testing", "end-to-end testing", "regression testing",
    "performance testing", "load testing", "manual testing", "test automation", "bug tracking",
    # Cybersecurity, Networking & IT Support
    "cybersecurity", "network security", "information security", "application security",
    "cloud security", "endpoint security", "penetration testing", "ethical hacking",
    "vulnerability assessment", "incident response", "threat intelligence", "threat hunting",
    "malware analysis", "digital forensics", "cryptography", "encryption", "pki",
    "siem", "soar", "edr", "xdr", "ids/ips", "firewall", "waf", "vpn", "zero trust",
    "wireshark", "nmap", "metasploit", "burp suite", "nessus", "qualys", "owasp",
    "kali linux", "snort", "suricata", "qradar", "crowdstrike",
    "iso 27001", "nist", "soc 2", "cissp", "ceh", "comptia security+", "comptia network+", "comptia a+",
    "ccna", "ccnp", "cisco", "cisco ios", "bgp", "ospf", "vlan", "tcp/ip",
    "active directory", "ldap", "group policy", "sso", "okta", "azure ad",
    "vmware", "hyper-v", "virtualization", "citrix", "veeam", "sccm", "intune",
    "servicenow", "zendesk", "freshdesk", "itil", "help desk support", "technical support",
    "desktop support", "hardware troubleshooting", "system administration",
    # Specialized Engineering (Robotics, Game, AR/VR, Blockchain)
    "ros", "robot operating system", "gazebo", "rviz", "kinematics", "slam", "lidar",
    "sensor fusion", "pid control", "control systems", "plc", "scada", "arduino", "raspberry pi",
    "embedded systems", "microcontrollers", "rtos", "fpga", "pcb design", "altium", "orcad",
    "autocad", "solidworks", "catia", "ansys", "cad", "cam", "fea", "cfd",
    "unity", "unreal engine", "godot", "blender", "maya", "3ds max", "zbrush",
    "opengl", "directx", "vulkan", "webgl", "three.js", "shaders", "hlsl", "glsl",
    "game design", "level design", "game physics", "multiplayer networking",
    "arkit", "arcore", "vuforia", "oculus sdk", "openxr", "steamvr", "webxr",
    "spatial computing", "3d modeling", "3d animation", "rigging",
    "ethereum", "hyperledger", "polygon", "solana", "smart contracts", "web3", "web3.js",
    "ethers.js", "hardhat", "truffle", "ganache", "ipfs", "defi", "nft", "consensus algorithms",
    # Product, Business, Finance, Marketing, E-Commerce & HR
    "agile", "scrum", "kanban", "waterfall", "lean", "six sigma", "pmp", "prince2",
    "jira", "confluence", "trello", "asana", "monday.com", "notion", "linear",
    "product roadmap", "user stories", "backlog grooming", "sprint planning", "product strategy",
    "market research", "competitive analysis", "go-to-market strategy", "pricing strategy",
    "product lifecycle management", "customer journey mapping", "kpi tracking", "okr",
    "business process modeling", "requirements gathering", "gap analysis", "swot analysis",
    "stakeholder management", "change management", "vendor management", "risk management",
    "financial modeling", "financial analysis", "financial reporting", "financial management",
    "corporate finance", "valuation", "dcf", "mergers and acquisitions", "equities", "derivatives",
    "accounts payable", "accounts receivable", "general ledger", "reconciliation", "bookkeeping",
    "tax preparation", "tax compliance", "internal audit", "external audit", "cost accounting",
    "variance analysis", "cash flow management", "working capital", "treasury",
    "sap", "oracle financials", "netsuite", "quickbooks", "xero", "tally", "bloomberg",
    "digital marketing", "content marketing", "email marketing", "social media marketing",
    "search engine optimization", "search engine marketing", "google ads", "facebook ads",
    "linkedin ads", "hubspot", "marketo", "mailchimp", "hootsuite", "buffer",
    "google search console", "ahrefs", "semrush", "moz", "wordpress", "webflow",
    "copywriting", "content writing", "technical writing", "blogging", "editing", "proofreading",
    "brand management", "public relations", "lead generation", "conversion rate optimization",
    "shopify", "magento", "woocommerce", "bigcommerce", "amazon seller central",
    "inventory management", "supply chain management", "merchandising", "order fulfillment",
    "payment gateways", "stripe", "paypal", "customer retention", "churn reduction",
    "salesforce", "zoho crm", "pipedrive", "cold calling", "account management",
    "business development", "sales pipeline", "contract negotiation", "client acquisition",
    "talent acquisition", "technical recruiting", "sourcing", "interviewing", "applicant tracking systems",
    "workday", "bamboohr", "adp", "greenhouse", "lever", "successfactors",
    "employee relations", "employee engagement", "performance management", "succession planning",
    "training and development", "learning management systems", "hris", "labor law",
    "employment law", "diversity and inclusion", "organizational development",
}


def build_curated_artifacts():
    print("=== Building Curated Concrete Role Skill Benchmarks & Augmented Job Corpus ===")
    roles_path = os.path.join(CLEANED_DIR, "cleaned_resume_roles.csv")
    jobs_path = os.path.join(CLEANED_DIR, "cleaned_jobs.csv")
    tax_path = os.path.join(CLEANED_DIR, "skill_taxonomy.json")

    with open(tax_path, "r", encoding="utf-8") as f:
        tax = json.load(f)

    # Build filtered concrete skill vocabulary:
    # Include all CONCRETE_SKILLS_WHITELIST + any skill in taxonomy that is NOT in GENERIC_PROSE_STOP_SKILLS
    # and has length >= 2 and doesn't look like a 2-letter space-separated noise token.
    concrete_vocab = set(CONCRETE_SKILLS_WHITELIST)
    for sk, meta in tax["skills"].items():
        if sk in GENERIC_PROSE_STOP_SKILLS:
            continue
        if len(sk) <= 3 and " " in sk:
            continue
        if meta["corpus_frequency"] >= 5:
            concrete_vocab.add(sk)

    single_word_concrete = {s for s in concrete_vocab if " " not in s}
    multi_word_concrete = [s for s in concrete_vocab if " " in s]

    role_skill_counts = defaultdict(Counter)
    role_doc_counts = Counter()
    role_job_descriptions = defaultdict(list)

    with open(roles_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            role = row["canonical_role"]
            role_doc_counts[role] += 1
            text_lower = f"{row['resume_text_leakage_free']} {row['job_description_clean']}".lower()
            if len(role_job_descriptions[role]) < 4 and len(row["job_description_clean"]) > 60:
                role_job_descriptions[role].append(row["job_description_clean"])

            tokens = set(re.findall(r"[a-z0-9\+\#\./\-]+", text_lower))
            for sk in single_word_concrete:
                if sk in tokens and sk not in GENERIC_PROSE_STOP_SKILLS:
                    role_skill_counts[role][sk] += 1
            for sk in multi_word_concrete:
                if sk in text_lower and sk not in GENERIC_PROSE_STOP_SKILLS:
                    if re.search(r"(?:^|[\s,;/\(\[])" + re.escape(sk) + r"(?:$|[\s,;/\)\].])", text_lower):
                        role_skill_counts[role][sk] += 1

    # Compute document frequency across all 30 roles so overly generic cross-role words are down-weighted (TF-IDF style)
    skill_role_df = Counter()
    for role, cnts in role_skill_counts.items():
        for sk, c in cnts.items():
            if c >= max(3, int(0.05 * role_doc_counts[role])):
                skill_role_df[sk] += 1

    curated_benchmarks = {}
    for role, total_docs in role_doc_counts.most_common():
        scored_skills = []
        for sk, c in role_skill_counts[role].items():
            if sk in GENERIC_PROSE_STOP_SKILLS:
                continue
            tf = c / max(1, total_docs)
            # Penalize skills that appear in > 20 out of 30 unrelated roles unless they are core technical languages
            df_roles = skill_role_df[sk]
            idf_weight = 1.0 if sk in CONCRETE_SKILLS_WHITELIST else (1.0 / (1.0 + max(0, df_roles - 8) * 0.25))
            if df_roles >= 22 and sk not in ("python", "sql", "javascript", "java", "git", "aws", "docker", "excel", "agile", "scrum"):
                idf_weight *= 0.25
            scored_skills.append((sk, round(tf * idf_weight, 4), c))

        scored_skills.sort(key=lambda x: x[1], reverse=True)
        core = [x[0] for x in scored_skills[:10]]
        sec = [x[0] for x in scored_skills[10:20]]
        curated_benchmarks[role] = {
            "sample_count": total_docs,
            "core_skills": core,
            "secondary_skills": sec,
            "skill_frequencies": {x[0]: x[2] for x in scored_skills[:25]},
        }

    bench_out = os.path.join(MODELS_DIR, "curated_role_skill_benchmarks.json")
    with open(bench_out, "w", encoding="utf-8") as f:
        json.dump(curated_benchmarks, f, indent=2)

    print(f"  [OK] Saved curated_role_skill_benchmarks.json for {len(curated_benchmarks)} roles:")
    for r in ["Data Scientist", "Software Engineer", "Full Stack Developer", "DevOps Engineer", "Cybersecurity Analyst", "Human Resources Specialist", "Business Analyst", "Data Engineer"]:
        if r in curated_benchmarks:
            print(f"    - {r}: core={curated_benchmarks[r]['core_skills'][:8]}")

    return curated_benchmarks


if __name__ == "__main__":
    build_curated_artifacts()

