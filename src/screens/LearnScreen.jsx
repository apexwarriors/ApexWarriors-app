// LEARN: our programming notes (Handouts 0-10). The PDFs live in public/notes/.
// To add a handout: put the PDF in public/notes/ and add one line to NOTES below.
import React from 'react';
import { BookOpen } from 'lucide-react';
import { Card, Title, Note } from '../components/ui.jsx';

const NOTES = [
  { n: 0,  file: 'handout00.pdf', title: 'How Does the Robot Hear Us?', about: 'Control Hub, Driver Hub, Wi-Fi names and software updates' },
  { n: 1,  file: 'handout01.pdf', title: 'Talking to a Robot in Java', about: 'Variables, if, loops, methods and classes' },
  { n: 2,  file: 'handout02.pdf', title: 'What Happens When You Press START?', about: 'One match from INIT to STOP' },
  { n: 3,  file: 'handout03.pdf', title: 'Change One Number, Not Fifty', about: 'Settings files and good names' },
  { n: 4,  file: 'handout04.pdf', title: 'How Does the Robot Feel the World?', about: 'Encoders, battery, camera, odometry, smoothing' },
  { n: 5,  file: 'handout05.pdf', title: 'How Can a Robot Drive Sideways?', about: 'Mecanum wheels and the four wheel lines' },
  { n: 6,  file: 'handout06.pdf', title: 'Why Does Our Shooter Slow Down?', about: 'The flywheel story, from our own logs' },
  { n: 7,  file: 'handout07.pdf', title: '30 Seconds Alone', about: 'Our Autonomous as a state machine' },
  { n: 8,  file: 'handout08.pdf', title: 'How Far Away Is the Hive?', about: 'AprilTags, distance and shooting tests' },
  { n: 9,  file: 'handout09.pdf', title: 'The Robot Keeps a Diary', about: 'Logs, CSV files and reading data' },
  { n: 10, file: 'handout10.pdf', title: 'Testing Like Scientists', about: 'Fair tests, test programs and checklists' }
];

export default function LearnScreen() {
  const base = import.meta.env.BASE_URL + 'notes/';
  return (
    <div className="space-y-4">
      <Card>
        <Title sub="Suryanarayana Kolluri | Apex Warriors (30451). Tap a handout to read it. They work without internet too.">Programming notes</Title>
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
      <Note>Start with Handout 0 and 1 if you are new. Handout 6 is our best story for the judges.</Note>
    </div>
  );
}
