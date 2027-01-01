import type { AppLocale } from '@/i18n/locale';

export interface HomeCopy {
  metaTitle: string;
  metaDescription: string;
  skipToContent: string;
  navAriaLabel: string;
  navWorkspaces: string;
  signIn: string;
  kicker: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroLead: string;
  explorePlatform: string;
  visitGymWebsite: string;
  workspacesTitle: string;
  workspacesSubtitle: string;
  platformTitle: string;
  platformSubtitle: string;
  workspaces: {
    superadmin: { name: string; detail: string };
    admin: { name: string; detail: string };
    manager: { name: string; detail: string };
    trainer: { name: string; detail: string };
  };
  capabilities: {
    members: { title: string; description: string };
    attendance: { title: string; description: string };
    finance: { title: string; description: string };
    training: { title: string; description: string };
    reports: { title: string; description: string };
    branches: { title: string; description: string };
  };
}

const HOME_COPY: Record<AppLocale, HomeCopy> = {
  en: {
    metaTitle: 'GymSmart 360 ERP | Gym Management Platform',
    metaDescription: 'A gym management platform for memberships, attendance, sales, finance, branch operations and personal training.',
    skipToContent: 'Skip to content',
    navAriaLabel: 'Main navigation',
    navWorkspaces: 'Workspaces',
    signIn: 'Sign in',
    kicker: 'GYM MANAGEMENT ERP',
    heroTitleLine1: 'Run your gym business.',
    heroTitleLine2: 'Connect every branch.',
    heroLead: 'Manage memberships, sales, finance, attendance and coaching in one platform for single and multi-branch gyms.',
    explorePlatform: 'Explore the platform',
    visitGymWebsite: 'Visit gym website',
    workspacesTitle: 'Role-based workspaces',
    workspacesSubtitle: 'Your account determines your workspace.',
    platformTitle: 'Gym management features',
    platformSubtitle: 'Tools for the front desk, business office and training floor.',
    workspaces: {
      superadmin: { name: 'Superadmin', detail: 'Gym accounts, platform billing, configuration and support.' },
      admin: { name: 'Admin', detail: 'Branch oversight, reporting, finance and staff.' },
      manager: { name: 'Manager', detail: 'Member services, sales, scheduling and daily operations.' },
      trainer: { name: 'Trainer', detail: 'Training sessions, workout and diet plans, and member progress.' },
    },
    capabilities: {
      members: { title: 'Member management', description: 'Member directory, membership plans, renewals and inquiries.' },
      attendance: { title: 'Attendance & scheduling', description: 'Member check-ins, staff attendance, trainer schedules and personal training assignments.' },
      finance: { title: 'Sales & finance', description: 'Membership sales, point of sale, payments, expenses and invoices.' },
      training: { title: 'Training & coaching', description: 'Workout plans, diet assignments, coaching sessions and member progress.' },
      reports: { title: 'Reports & analytics', description: 'Membership trends, revenue, expenses and branch performance.' },
      branches: { title: 'Branches & staff', description: 'Gym branches, staff records, payroll and access permissions.' },
    },
  },
  hi: {
    metaTitle: 'GymSmart 360 ERP | जिम प्रबंधन प्लेटफ़ॉर्म',
    metaDescription: 'सदस्यता, उपस्थिति, बिक्री, वित्त, शाखा संचालन और पर्सनल ट्रेनिंग के लिए एक संपूर्ण जिम प्रबंधन प्लेटफ़ॉर्म।',
    skipToContent: 'मुख्य सामग्री पर जाएँ',
    navAriaLabel: 'मुख्य नेविगेशन',
    navWorkspaces: 'कार्यक्षेत्र',
    signIn: 'साइन इन करें',
    kicker: 'जिम प्रबंधन ERP',
    heroTitleLine1: 'अपना जिम व्यवसाय चलाएँ।',
    heroTitleLine2: 'हर शाखा को जोड़ें।',
    heroLead: 'सिंगल और मल्टी-ब्रांच जिम के लिए एक ही प्लेटफ़ॉर्म पर सदस्यता, बिक्री, वित्त, उपस्थिति और कोचिंग प्रबंधित करें।',
    explorePlatform: 'प्लेटफ़ॉर्म देखें',
    visitGymWebsite: 'जिम वेबसाइट देखें',
    workspacesTitle: 'भूमिका-आधारित कार्यक्षेत्र',
    workspacesSubtitle: 'आपका खाता आपका कार्यक्षेत्र तय करता है।',
    platformTitle: 'जिम प्रबंधन सुविधाएँ',
    platformSubtitle: 'फ्रंट डेस्क, बिज़नेस ऑफिस और ट्रेनिंग फ्लोर के लिए उपकरण।',
    workspaces: {
      superadmin: { name: 'सुपरएडमिन', detail: 'जिम खाते, प्लेटफ़ॉर्म बिलिंग, कॉन्फ़िगरेशन और सहायता।' },
      admin: { name: 'एडमिन', detail: 'शाखा निगरानी, रिपोर्टिंग, वित्त और स्टाफ़ प्रबंधन।' },
      manager: { name: 'मैनेजर', detail: 'सदस्य सेवाएँ, बिक्री, शेड्यूलिंग और दैनिक संचालन।' },
      trainer: { name: 'ट्रेनर', detail: 'प्रशिक्षण सत्र, वर्कआउट और डाइट प्लान, और सदस्य प्रगति।' },
    },
    capabilities: {
      members: { title: 'सदस्य प्रबंधन', description: 'सदस्य निर्देशिका, सदस्यता प्लान, नवीनीकरण और पूछताछ।' },
      attendance: { title: 'उपस्थिति और शेड्यूलिंग', description: 'सदस्य चेक-इन, स्टाफ़ उपस्थिति, ट्रेनर शेड्यूल और पर्सनल ट्रेनिंग असाइनमेंट।' },
      finance: { title: 'बिक्री और वित्त', description: 'सदस्यता बिक्री, पॉइंट ऑफ़ सेल, भुगतान, खर्च और चालान।' },
      training: { title: 'प्रशिक्षण और कोचिंग', description: 'वर्कआउट प्लान, डाइट असाइनमेंट, कोचिंग सत्र और सदस्य प्रगति।' },
      reports: { title: 'रिपोर्ट और विश्लेषण', description: 'सदस्यता रुझान, राजस्व, खर्च और शाखा प्रदर्शन।' },
      branches: { title: 'शाखाएँ और स्टाफ़', description: 'जिम शाखाएँ, स्टाफ़ रिकॉर्ड, वेतन और एक्सेस अनुमतियाँ।' },
    },
  },
};

export function getHomeCopy(locale: AppLocale): HomeCopy {
  return HOME_COPY[locale] ?? HOME_COPY.en;
}
