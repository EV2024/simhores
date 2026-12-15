import { CheckpointGate, ObstacleData, TrainingLessonId } from '../core/Types';
import { getCourseSetupForLesson } from '../environment/CoursePath';
import { HorseMotionState } from '../horse/HorseMotionState';
import { RiderAidState, RiderInputState } from '../rider/RiderInputState';
import { getLessonDefinition, LessonDefinition, LessonObjective } from './Lessons';

export interface CourseTickOutput {
  objectives: LessonObjective[];
  gates: CheckpointGate[];
  coachingHint: string;
  allCompleted: boolean;
  newlyCompletedIds: string[];
}

/**
 * Evaluates live lesson objectives, spatial checkpoint gates, and contextual coaching prompts.
 */
export class CourseRunner {
  private lesson: LessonDefinition;
  private objectives: LessonObjective[] = [];
  private gates: CheckpointGate[] = [];
  private obstacles: ObstacleData[] = [];

  // Stateful objective progress trackers
  private l1LeftReinTested = false;
  private l1RightReinTested = false;
  private l1BalanceTimer = 0;
  private l4TrotGate1Reached = false;
  private l4TrotGate2Reached = false;
  private l4EnteredTrot = false;
  private l5CanterGate1Reached = false;
  private l5CanterGate2Reached = false;
  private l5EnteredCanter = false;
  private clearedObstacleIds = new Set<string>();

  constructor(lessonId: TrainingLessonId = 'lesson-02') {
    this.lesson = getLessonDefinition(lessonId);
    this.loadLesson(lessonId);
  }

  loadLesson(lessonId: TrainingLessonId): {
    lesson: LessonDefinition;
    spawnX: number;
    spawnZ: number;
    spawnHeading: number;
    obstacles: ObstacleData[];
    gates: CheckpointGate[];
  } {
    this.lesson = getLessonDefinition(lessonId);
    this.objectives = this.lesson.objectives.map((o) => ({ ...o, completed: false }));
    const setup = getCourseSetupForLesson(lessonId);
    this.gates = setup.gates.map((g) => ({ ...g, reached: false }));
    this.obstacles = setup.obstacles.map((o) => ({ ...o }));

    this.l1LeftReinTested = false;
    this.l1RightReinTested = false;
    this.l1BalanceTimer = 0;
    this.l4TrotGate1Reached = false;
    this.l4TrotGate2Reached = false;
    this.l4EnteredTrot = false;
    this.l5CanterGate1Reached = false;
    this.l5CanterGate2Reached = false;
    this.l5EnteredCanter = false;
    this.clearedObstacleIds.clear();

    return {
      lesson: this.lesson,
      spawnX: setup.spawnX,
      spawnZ: setup.spawnZ,
      spawnHeading: setup.spawnHeading,
      obstacles: this.obstacles,
      gates: this.gates,
    };
  }

  getLesson(): LessonDefinition {
    return this.lesson;
  }

  getObstacles(): ObstacleData[] {
    return this.obstacles;
  }

  getGates(): CheckpointGate[] {
    return this.gates;
  }

  getObjectives(): LessonObjective[] {
    return this.objectives;
  }

  markObstacleCleared(obstacleId: string): void {
    this.clearedObstacleIds.add(obstacleId);
  }

  private completeObjective(id: string, newlyCompleted: string[]): void {
    const obj = this.objectives.find((o) => o.id === id);
    if (obj && !obj.completed) {
      obj.completed = true;
      newlyCompleted.push(id);
    }
  }

  private checkGateHit(gate: CheckpointGate, motion: HorseMotionState): boolean {
    if (gate.reached) return true;
    const dx = motion.position.x - gate.position.x;
    const dz = motion.position.z - gate.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= gate.radius) {
      if (!gate.requiredGait || motion.gait === gate.requiredGait) {
        gate.reached = true;
        return true;
      }
    }
    return false;
  }

  update(
    input: RiderInputState,
    aids: RiderAidState,
    motion: HorseMotionState,
    dt: number
  ): CourseTickOutput {
    const newlyCompletedIds: string[] = [];
    let coachingHint = this.lesson.instructions[0] ?? '';

    const id = this.lesson.id;

    if (id === 'lesson-01') {
      if (input.leftRein >= 0.45) this.l1LeftReinTested = true;
      if (input.rightRein >= 0.45) this.l1RightReinTested = true;
      if (this.l1LeftReinTested && this.l1RightReinTested) {
        this.completeObjective('l1-rein-check', newlyCompletedIds);
      }

      if (Math.abs(input.leftStirrup - input.rightStirrup) <= 0.12 && input.leftStirrup >= 0.3) {
        this.l1BalanceTimer += dt;
        if (this.l1BalanceTimer >= 2.0) {
          this.completeObjective('l1-stirrup-check', newlyCompletedIds);
        }
      }

      if (motion.gait === 'WALK' || motion.gait === 'TROT' || motion.gait === 'CANTER') {
        this.completeObjective('l1-leg-check', newlyCompletedIds);
      }

      if (!this.objectives[0].completed) {
        coachingHint = '请分别拉动左、右缰绳超过 0.45 以测试张力传感器响应';
      } else if (!this.objectives[1].completed) {
        coachingHint = '保持左右马镫均衡承重（差值 ≤ 0.12）维持 2 秒';
      } else if (!this.objectives[2].completed) {
        coachingHint = '轻放双缰并压下双腿推进（≥ 0.30），感受马匹由立定进入慢步';
      } else {
        coachingHint = '基础传感器检查完成，准备结算或继续自由体验';
      }
    } else if (id === 'lesson-02') {
      if (motion.gait === 'WALK') {
        this.completeObjective('l2-enter-walk', newlyCompletedIds);
      }
      if (this.gates[0] && this.checkGateHit(this.gates[0], motion)) {
        this.completeObjective('l2-gate-1', newlyCompletedIds);
      }
      if (this.gates[0]?.reached && this.gates[1] && this.checkGateHit(this.gates[1], motion)) {
        if (motion.gait === 'HALT') {
          this.completeObjective('l2-gate-2', newlyCompletedIds);
        }
      }

      if (!this.objectives[0].completed) {
        coachingHint = '保持双缰轻柔接触（约 0.12），将双腿推进调至 0.35 起步慢步';
      } else if (!this.gates[0]?.reached) {
        coachingHint = '维持慢步节奏沿着中线向前，穿过地面金色 X 点标志圈';
      } else if (!this.gates[1]?.reached) {
        coachingHint = '继续慢步前往前方 C 端停止区';
      } else if (!this.objectives[2].completed) {
        coachingHint = '已抵达停止区，同时收紧左右缰绳（≥ 0.65）完成平稳立定';
      } else {
        coachingHint = '立定动作稳健完成';
      }
    } else if (id === 'lesson-03') {
      if (this.gates[0] && this.checkGateHit(this.gates[0], motion)) {
        this.completeObjective('l3-left-gate', newlyCompletedIds);
      }
      if (this.gates[1] && this.checkGateHit(this.gates[1], motion)) {
        this.completeObjective('l3-center-gate', newlyCompletedIds);
      }
      if (this.gates[2] && this.checkGateHit(this.gates[2], motion)) {
        this.completeObjective('l3-right-gate', newlyCompletedIds);
      }

      if (!this.gates[0]?.reached) {
        coachingHint = '起步向前，增大左缰拉力（配合右腿辅助）向左侧 E 点转弯圈行进';
      } else if (!this.gates[1]?.reached) {
        coachingHint = '适当调整右缰回正方向，前往 C 端中线回正点';
      } else if (!this.gates[2]?.reached) {
        coachingHint = '增大右缰拉力转向右侧 B 点转弯圈';
      } else {
        coachingHint = '左右转向与颈部屈曲控制完成';
      }
    } else if (id === 'lesson-04') {
      if (motion.gait === 'TROT') {
        this.l4EnteredTrot = true;
        this.completeObjective('l4-enter-trot', newlyCompletedIds);
      }
      if (this.gates[0] && this.checkGateHit(this.gates[0], motion)) {
        this.l4TrotGate1Reached = true;
      }
      if (this.gates[1] && this.checkGateHit(this.gates[1], motion)) {
        this.l4TrotGate2Reached = true;
      }
      if (this.l4TrotGate1Reached && this.l4TrotGate2Reached) {
        this.completeObjective('l4-trot-gates', newlyCompletedIds);
      }
      if (
        this.l4EnteredTrot &&
        this.l4TrotGate2Reached &&
        (motion.gait === 'WALK' || motion.gait === 'HALT')
      ) {
        this.completeObjective('l4-down-walk', newlyCompletedIds);
      }

      if (!this.l4EnteredTrot) {
        coachingHint = '先由慢步推进，双腿加压至 0.60 以上并放松双缰进入「快步 Trot」';
      } else if (!this.l4TrotGate2Reached) {
        coachingHint = '保持两拍对角快步节奏，依次穿过前后两处快步门';
      } else if (!this.objectives[2].completed) {
        coachingHint = '适当收紧双缰（约 0.55）并减少腿部推进，柔顺降回慢步';
      } else {
        coachingHint = '慢步与快步双向转换完成';
      }
    } else if (id === 'lesson-05') {
      if (motion.gait === 'CANTER') {
        this.l5EnteredCanter = true;
        this.completeObjective('l5-enter-canter', newlyCompletedIds);
      }
      if (this.gates[0] && this.checkGateHit(this.gates[0], motion)) {
        this.l5CanterGate1Reached = true;
      }
      if (this.gates[1] && this.checkGateHit(this.gates[1], motion)) {
        this.l5CanterGate2Reached = true;
      }
      if (this.l5CanterGate1Reached && this.l5CanterGate2Reached) {
        this.completeObjective('l5-canter-gates', newlyCompletedIds);
      }
      if (
        this.l5EnteredCanter &&
        this.l5CanterGate2Reached &&
        (motion.gait === 'TROT' || motion.gait === 'WALK' || motion.gait === 'HALT')
      ) {
        this.completeObjective('l5-down-trot', newlyCompletedIds);
      }

      if (!this.l5EnteredCanter) {
        coachingHint = '快步基础上将双腿推进增至 0.85 并略微前倾，发进三拍「跑步 Canter」';
      } else if (!this.l5CanterGate2Reached) {
        coachingHint = '保持跑步动力通过发进门，并略带左缰弯向左侧弯道门';
      } else if (!this.objectives[2].completed) {
        coachingHint = '稳住骑坐，双缰柔和半减却降回快步';
      } else {
        coachingHint = '跑步发进与回落控制完成';
      }
    } else if (id === 'lesson-06') {
      if (motion.gait === 'CANTER' || motion.jumpPhase !== 'NONE') {
        this.completeObjective('l6-canter-approach', newlyCompletedIds);
      }
      if (this.clearedObstacleIds.has('obs-center-vertical')) {
        this.completeObjective('l6-jump-1', newlyCompletedIds);
      }
      if (this.clearedObstacleIds.has('obs-north-oxer')) {
        this.completeObjective('l6-jump-2', newlyCompletedIds);
      }

      if (!this.objectives[0].completed) {
        coachingHint = '沿中线直对障碍加速进入「跑步 Canter」，准备起跳路线';
      } else if (motion.jumpPhase === 'APPROACH') {
        coachingHint =
          aids.jumpPreparationAid >= 0.45
            ? '起跳准备姿态良好，保持重心前倾与手部跟随！'
            : '正在接近障碍：请前倾重心（forwardLean ≥ 0.65）并稳踩马镫进入轻骑坐！';
      } else if (motion.jumpPhase === 'FLIGHT' || motion.jumpPhase === 'TAKEOFF') {
        coachingHint = '腾空过障中：双手轻柔前送随动，避免拉扯马嘴';
      } else if (!this.objectives[1].completed) {
        coachingHint = '以跑步姿态直对第 1 道红白障碍，接近时前倾重心准备起跳';
      } else if (!this.objectives[2].completed) {
        coachingHint = '已越过第 1 道障碍！保持跑步直线继续跨越第 2 道组合障碍';
      } else {
        coachingHint = '全部障碍跨越完成，可平稳收缰立定';
      }
    }

    const allCompleted = this.objectives.every((o) => o.completed);
    return {
      objectives: this.objectives.map((o) => ({ ...o })),
      gates: this.gates,
      coachingHint,
      allCompleted,
      newlyCompletedIds,
    };
  }
}
