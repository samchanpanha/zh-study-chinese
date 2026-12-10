export const incentive = {
  entry: 'Growth & Rewards',
  entryHint: 'Growth points, daily question and achievements',
  growth: 'Growth Points',
  level: 'Level',
  streak: 'Study Streak',
  weekGrowth: 'Growth This Week',
  todayAnswered: 'Answered Today',
  todayAccuracy: 'Accuracy Today',
  nextLevel: (value: number) => `${value} pts to the next level`,
  maxLevel: 'Maximum level reached',
  points: 'pts',
  days: 'days',

  comboTitle: 'Combo',
  comboHint: 'Consecutive correct answers multiply your points',

  dailyTitle: 'Daily Question',
  dailyDesc: 'One question a day; a correct answer earns +5 growth points',
  dailyStart: 'Start Answering',
  dailyDone: 'Completed today',
  dailySubmit: 'Submit Answer',
  dailyCorrect: 'Correct! +5 growth points',
  dailyWrong: 'Not quite — take a look at the explanation',
  dailyAnswered: 'Already answered',
  dailyAnswer: 'Correct Answer',
  dailySolution: 'Explanation',
  dailyEmpty: 'No suitable questions for this grade in the bank yet',

  achievementsTitle: 'Achievements',
  achievementsDesc: 'Unlocked automatically when you meet the conditions',
  achievementsUnlocked: 'Unlocked',
  achievementsLocked: 'Locked',
  achievementsProgress: 'Unlocked {done} / {total}',

  calendarTitle: 'Study Calendar',
  calendarDesc: 'Darker days mean more questions answered',
  calendarEmpty: 'No study records for this month',
  calendarDay: (answered: number, correct: number) => `${answered} answered, ${correct} correct`,

  growthTitle: 'Growth Curve',
  growthDesc: 'Growth points earned over the last 14 days',
  growthEmpty: 'No growth point records yet',

  practiceCombo: (streak: number, multiplier: number) => `Combo ${streak} ×${multiplier}`
}
