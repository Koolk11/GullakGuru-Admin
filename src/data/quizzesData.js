export const quizzesData = [
  {
    id: 'QUIZ-001',
    title: 'Fractions Quick Check',
    description: 'Short quiz to test understanding of basic fractions.',
    questions: [
      {
        id: 'QQ-001',
        title: 'What is 1/2 + 1/4?',
        options: [
          { id: 'A', text: '1/4' },
          { id: 'B', text: '2/3' },
          { id: 'C', text: '3/4' },
          { id: 'D', text: '1' }
        ],
        correctOptionId: 'C'
      },
      {
        id: 'QQ-002',
        title: 'What fraction is shaded if 2 out of 5 parts are colored?',
        options: [
          { id: 'A', text: '2/5' },
          { id: 'B', text: '3/5' },
          { id: 'C', text: '1/5' },
          { id: 'D', text: '5/2' }
        ],
        correctOptionId: 'A'
      }
    ],
    createdAt: '2026-03-09'
  },
  {
    id: 'QUIZ-002',
    title: 'Plant Science Review',
    description: 'Topic-end assessment for ecosystems chapter.',
    questions: [
      {
        id: 'QQ-003',
        title: 'What is photosynthesis?',
        options: [
          { id: 'A', text: 'Plant respiration at night' },
          { id: 'B', text: 'Process by which plants make food using sunlight' },
          { id: 'C', text: 'Water cycle process' },
          { id: 'D', text: 'Leaf shedding process' }
        ],
        correctOptionId: 'B'
      }
    ],
    createdAt: '2026-03-10'
  }
];
