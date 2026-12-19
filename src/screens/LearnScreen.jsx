// LEARN: our programming notes (Handouts 0-10). The PDFs live in public/notes/.
// To add a handout: put the PDF in public/notes/ and add one line to NOTES below.
import React from 'react';
import { BookOpen } from 'lucide-react';
import { Card, Title, Note } from '../components/ui.jsx';

const NOTES = [
  { n: 0,  file: 'handout00.pdf', title: 'How Does the Robot Hear Us?', about: 'Connect the Driver Hub and keep everything up to date' },
  { n: 1,  file: 'handout01.pdf', title: 'Talking to a Robot in Java', about: 'Your first Java: boxes, choices and loops' },
  { n: 2,  file: 'handout02.pdf', title: 'What Happens When You Press START?', about: 'Follow the robot’s brain through a whole match' },
  { n: 3,  file: 'handout03.pdf', title: 'Change One Number, Not Fifty', about: 'How one settings file keeps our code tidy' },
  { n: 4,  file: 'handout04.pdf', title: 'How Does the Robot Feel the World?', about: 'Meet our robot’s five senses' },
  { n: 5,  file: 'handout05.pdf', title: 'How Can a Robot Drive Sideways?', about: 'The math that makes our robot slide like a crab' },
  { n: 6,  file: 'handout06.pdf', title: 'Why Does Our Shooter Slow Down?', about: 'How we made our flywheel 6 times faster' },
  { n: 7,  file: 'handout07.pdf', title: '30 Seconds Alone', about: 'How our robot drives itself, second by second' },
  { n: 8,  file: 'handout08.pdf', title: 'How Far Away Is the Hive?', about: 'Our camera, a little math and 269 shooting tests' },
  { n: 9,  file: 'handout09.pdf', title: 'The Robot Keeps a Diary', about: 'How 642 logged runs help us improve' },
  { n: 10, file: 'handout10.pdf', title: 'Testing Like Scientists', about: 'How we test, learn and get better' }
];

export default function LearnScreen() {
  const base = import.meta.env.BASE_URL + 'notes/';
  return (
    <div className="space-y-4">
      <a href="https://apexwarriors.github.io/apex-learn-java/" target="_blank" rel="noopener"
        className="block rounded-xl bg-ink text-white p-4 hover:opacity-95">
        <span className="block font-display font-bold text-xl leading-tight">Start Learn Java →</span>
        <span className="block text-sm text-white/70">Short lessons with activities and quizzes. Study at home, bring your questions to the meeting.</span>
      </a>
      <Card>
        <Title sub="Apex Warriors | Team 30451. Tap a handout to read it. Works without internet too.">Programming notes</Title>
        <ul className="divide-y divide-mist/70">
          {NOTES.map((h) => (
            <li key={h.n}>
              <a href={base + h.file} target="_blank" rel="noopener" className="flex items-center gap-3 py-3 hover:bg-field rounded-lg px-1">
                <span className="flex items-center justify-center w-10 h-10 rounded-full bg-field font-display font-bold text-lg shrink-0">{h.n}</span>
                <span className="min-w-0">
                  <span className="block font-display font-bold text-lg leading-tight">{h.title}</span>
                  <span className="block text-sm text-steel">{h.about}</span>
                </span>
                <BookOpen className="w-5 h-5 text-steel ml-auto shrink-0" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </Card>
      <Note>New to the team? Start with Handouts 0 and 1. Want our best story? Read Handout 6.</Note>
    </div>
  );
}
