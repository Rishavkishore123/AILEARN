
// --- MOCK PROFILES FOR SIMULATION --- //

// 1. ALFAIZ (Student)
export const profileAlfaiz = {
  id: 'user-alfaiz',
  name: 'Alfaiz',
  email: 'alfaiz@lrnai.com',
  role: 'student',
  onboardingComplete: true,
  schoolName: 'LrnAi Academy',
  exam: 'NEET',
  examLevel: '12th',
  subjects: ['Physics', 'Chemistry', 'Biology'],
  testHistory: [],
  understandingHistory: [],
  concentrationHistory: [],
  institutionId: 'inst-lrnai' 
};

// 2. ANURAG (Teacher)
export const profileAnurag = {
    id: 'user-anurag',
    name: 'Anurag',
    email: 'anurag@lrnai.com',
    role: 'teacher',
    onboardingComplete: true,
    institutionId: 'inst-lrnai',
    institutionName: 'LrnAi Institute',
    subjects: ['Physics', 'Mathematics'],
    batches: ['batch-neet-12-b', 'batch-jee-11-a']
};

// 3. LRNAI INSTITUTE (Institution)
export const profileInstitute = {
    id: 'user-inst-lrnai',
    name: 'LrnAi Institute',
    email: 'admin@lrnai.com',
    role: 'institution',
    onboardingComplete: true,
    institutionName: 'LrnAi Institute'
};

// --- GENERIC MOCKS --- //
export const mockStudentProfile = {
  id: 'user-student-1',
  name: 'Student User',
  email: 'student@test.com',
  role: 'student',
  onboardingComplete: false,
  schoolName: 'Demo School',
  exam: '', 
  examLevel: '', 
  subjects: [],
  testHistory: [],
  institutionId: 'inst-demo' 
};

export const mockTeacherProfile = {
    id: 'user-teacher-1',
    name: 'Demo Teacher',
    email: 'teacher@test.com',
    role: 'teacher',
    onboardingComplete: true,
    institutionId: 'inst-demo',
    institutionName: 'Demo School',
    subjects: ['Biology'],
    batches: ['batch-1']
};

export const mockInstitutionProfile = {
    id: 'user-inst-1',
    name: 'Admin',
    email: 'admin@test.com',
    role: 'institution',
    onboardingComplete: true,
    institutionName: 'Demo School'
};

// --- DATA --- //
export const mockBatches = [
  { id: 'batch-neet-12-b', course: 'NEET', className: '12th Grade - Sec B', subject: 'Biology' },
  { id: 'batch-jee-11-a', course: 'JEE', className: '11th Grade - Sec A', subject: 'Physics' },
];

export const mockTeachers = [
    { id: 't1', name: 'Anurag', username: 'anurag_phy', subjects: ['Physics'], rating: 98, scoreLift: 12 },
    { id: 't2', name: 'Suresh', username: 'suresh_chem', subjects: ['Chemistry'], rating: 89, scoreLift: 5 },
];

export const mockDailyQuizAnalysis = {
  participation: 12,
  averageScore: 78,
  topicUnderstanding: [
    { topic: 'Mechanics', score: 85 },
    { topic: 'Thermodynamics', score: 65 },
  ],
};

export const mockStudentsAtRisk = [
  { name: 'Rahul K.', testsTaken: 2, avgAccuracy: 45 },
  { name: 'Priya S.', testsTaken: 1, avgAccuracy: 30 },
];

export const mockStudentReport = {
  name: 'Alfaiz',
  batch: 'NEET - 12th',
  avgAccuracy: 72,
  testsTaken: 8,
  bestSubject: 'Biology',
  needsFocus: 'Physics',
  subjectProficiency: { 'Biology': 88, 'Physics': 60, 'Chemistry': 75 },
  recentTestHistory: [{ name: 'Mock Test 1', date: 'Yesterday', score: 72, correct: 18, total: 25 }]
};