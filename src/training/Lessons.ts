import { TrainingLessonId } from '../core/Types';

export interface LessonObjective {
  id: string;
  label: string;
  completed: boolean;
}

export interface LessonDefinition {
  id: TrainingLessonId;
  number: string;
  title: string;
  subtitle: string;
  difficulty: '入门' | '基础' | '进阶';
  goal: string;
  instructions: string[];
  targetDurationMin: number;
  objectives: Array<{ id: string; label: string }>;
}

export const TRAINING_LESSONS: LessonDefinition[] = [
  {
    id: 'lesson-01',
    number: 'Lesson 01',
    title: '基础设备校准',
    subtitle: '传感器零点、缰绳接触与马镫平衡检查',
    difficulty: '入门',
    goal: '验证左右缰绳拉力、马镫压力及骑手辅助信号链路的响应精度与对称性。',
    instructions: [
      '展开底部「硬件仿真面板」或连接真实传感器，轻拉左右缰绳确认接触张力变化。',
      '保持双侧马镫压力均衡（左/右约 0.50），体验坐骨中立平衡。',
      '轻压双侧腿部辅助信号（≥ 0.30）触发前进指令后收缰立定。',
    ],
    targetDurationMin: 1,
    objectives: [
      { id: 'l1-rein-check', label: '测试左右缰绳拉力响应（均超过 0.45）' },
      { id: 'l1-stirrup-check', label: '保持双侧马镫均衡承重 2 秒' },
      { id: 'l1-leg-check', label: '给出双腿推进辅助使马匹进入慢步' },
    ],
  },
  {
    id: 'lesson-02',
    number: 'Lesson 02',
    title: '慢步与停止',
    subtitle: '四拍慢步节律建立与半减却立定',
    difficulty: '入门',
    goal: '通过柔和双腿推进建立稳定四拍慢步，沿中线穿过标志点，再通过双缰持续收紧完成平稳立定。',
    instructions: [
      '轻放双缰（约 0.10-0.18），给予双腿约 0.35 辅助推进，马匹将转入「慢步 Walk」。',
      '保持中线直行，以慢步姿态依次经过地面 X 点与 C 端停止区。',
      '进入停止区后，同时收紧左右缰绳（≥ 0.65）维持 0.5 秒完成平稳立定。',
    ],
    targetDurationMin: 2,
    objectives: [
      { id: 'l2-enter-walk', label: '由立定转换至稳定慢步（Walk）' },
      { id: 'l2-gate-1', label: '以慢步节奏通过 X 点慢步标志' },
      { id: 'l2-gate-2', label: '抵达 C 端停止区并平稳收缰立定（Halt）' },
    ],
  },
  {
    id: 'lesson-03',
    number: 'Lesson 03',
    title: '左右转向',
    subtitle: '内外侧缰绳差异与单侧腿辅助绕行',
    difficulty: '基础',
    goal: '利用左右缰绳张力差与内外侧腿辅助协调完成左转、回正及右转弯道控向。',
    instructions: [
      '先推进进入慢步或快步，观察左转弯点方向标记。',
      '左转时适度增加左缰拉力（略高于右缰）并配合右腿辅助，观察马头颈向内侧屈曲。',
      '依次通过 E 点左转弯点、C 端回正点与 B 点右转弯点。',
    ],
    targetDurationMin: 2,
    objectives: [
      { id: 'l3-left-gate', label: '向左控向并通过 E 点左转弯点' },
      { id: 'l3-center-gate', label: '调整双缰平衡回正至 C 端回正点' },
      { id: 'l3-right-gate', label: '向右控向并通过 B 点右转弯点' },
    ],
  },
  {
    id: 'lesson-04',
    number: 'Lesson 04',
    title: '慢步与快步转换',
    subtitle: '两拍对角线快步节律与上下转换',
    difficulty: '基础',
    goal: '体会四拍慢步向两拍对角线快步（Trot）的过渡节奏，完成定速维持后再柔顺降回慢步。',
    instructions: [
      '先启动慢步，随后增加双腿推进至 0.55 以上并保持轻柔缰绳接触。',
      '观察视野垂直节律与马匹对角步态频率提升，在快步状态通过前后两个快步门。',
      '通过第二个门后收紧双缰减速（slowAid）平滑降回慢步或立定。',
    ],
    targetDurationMin: 2,
    objectives: [
      { id: 'l4-enter-trot', label: '由慢步平稳升档至快步（Trot）' },
      { id: 'l4-trot-gates', label: '维持快步通过两个快步控制门' },
      { id: 'l4-down-walk', label: '收缰半减却平稳降回慢步或立定' },
    ],
  },
  {
    id: 'lesson-05',
    number: 'Lesson 05',
    title: '快步与跑步转换',
    subtitle: '三拍跑步发进、腾空感与弯道控制',
    difficulty: '进阶',
    goal: '从快步发进三拍跑步（Canter），感受明显的躯干前后起伏与悬空瞬间，并完成弯道维持。',
    instructions: [
      '由慢步升至快步后，将双腿推进增至 0.80 以上并稍稍前倾重心（约 0.48）。',
      '进入跑步（Canter）后保持双手稳定给缰，避免过度拉扯中断动力。',
      '在跑步姿态下通过直道发进门及左侧弯道门，然后收缰降回快步。',
    ],
    targetDurationMin: 3,
    objectives: [
      { id: 'l5-enter-canter', label: '由快步发进三拍跑步（Canter）' },
      { id: 'l5-canter-gates', label: '以跑步姿态通过发进门与弯道门' },
      { id: 'l5-down-trot', label: '平衡收缰回落至快步或慢步' },
    ],
  },
  {
    id: 'lesson-06',
    number: 'Lesson 06',
    title: '基础障碍跳跃',
    subtitle: '接近障碍、两步轻骑坐与腾空跨越',
    difficulty: '进阶',
    goal: '以跑步节奏对准障碍中线，在起跳前转为前倾两步轻骑坐并给缰，完成标准 6 阶段障碍跳跃。',
    instructions: [
      '沿中线由快步发进跑步（Canter），保持直对前方红白横木障碍。',
      '接近障碍（约 5 米内）时前倾重心（forwardLean ≥ 0.60）、双脚稳踩马镫并适当放松缰绳，给出起跳准备辅助。',
      '跨越两道场地障碍并保持落地后平衡恢复跑步或平稳收缰立定。',
    ],
    targetDurationMin: 3,
    objectives: [
      { id: 'l6-canter-approach', label: '以跑步姿态对准前方障碍物进入接近区' },
      { id: 'l6-jump-1', label: '完成第 1 道「中央单横木障碍」跨越' },
      { id: 'l6-jump-2', label: '完成第 2 道「C 端组合障碍」跨越' },
    ],
  },
];

export function getLessonDefinition(id: TrainingLessonId): LessonDefinition {
  return TRAINING_LESSONS.find((l) => l.id === id) ?? TRAINING_LESSONS[0];
}
