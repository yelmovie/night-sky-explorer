// The same scope statement is shown and read aloud; existing video/voice assets stay intact.
export const lunarModelVoice = {
  id: 'model-phase-scope', speaker: '달토끼 기록원 루미',
  text: '우리나라에서 본 달의 모습이에요. 날짜는 연습용이라 실제 달력과 달라요.',
  src: '/assets/audio/voices/el-model-phase-scope-v2.mp3',
};

export const lunarPhaseAngle = day => day / 29.53 * Math.PI * 2;
