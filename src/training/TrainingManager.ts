import { globalEventBus } from '../core/EventBus';
import { TrainingLessonId, TrainingRecord } from '../core/Types';
import { HorseMotionState } from '../horse/HorseMotionState';
import { RiderAidState, RiderInputState } from '../rider/RiderInputState';
import { TrainingStorage } from '../storage/TrainingStorage';
import { CourseRunner, CourseTickOutput } from './CourseRunner';
import { ScoringEngine } from './ScoringEngine';

export class TrainingManager {
  readonly courseRunner = new CourseRunner();
  readonly scoringEngine = new ScoringEngine();
  private completedTriggered = false;

  startLesson(lessonId: TrainingLessonId) {
    const setup = this.courseRunner.loadLesson(lessonId);
    this.scoringEngine.reset(setup.obstacles.length);
    this.completedTriggered = false;
    return setup;
  }

  onObstacleCleared(obstacleId: string, clean: boolean): void {
    this.scoringEngine.recordObstacleResult(clean);
    if (clean || obstacleId) {
      this.courseRunner.markObstacleCleared(obstacleId);
    }
  }

  updateFixed(
    input: RiderInputState,
    aids: RiderAidState,
    motion: HorseMotionState,
    dt: number
  ): CourseTickOutput {
    this.scoringEngine.sample(input, aids, motion, dt);
    const out = this.courseRunner.update(input, aids, motion, dt);
    for (const objId of out.newlyCompletedIds) {
      globalEventBus.emit('training:objectiveCompleted', { objectiveId: objId });
    }
    return out;
  }

  hasFinishedObjectives(): boolean {
    return this.courseRunner.getObjectives().every((o) => o.completed);
  }

  markAutoFinishOnce(): boolean {
    if (this.completedTriggered) return false;
    this.completedTriggered = true;
    return true;
  }

  finalizeReport(): TrainingRecord {
    const lesson = this.courseRunner.getLesson();
    const objectives = this.courseRunner.getObjectives();
    const completedCount = objectives.filter((o) => o.completed).length;
    const snap = this.scoringEngine.computeResult(completedCount, objectives.length);
    const passed = completedCount === objectives.length || snap.overallScore >= 75;

    const record: TrainingRecord = {
      id: `${lesson.id}-${Date.now()}`,
      lessonId: lesson.id,
      lessonTitle: `${lesson.number} · ${lesson.title}`,
      completedAt: Date.now(),
      durationSec: snap.durationSec,
      overallScore: snap.overallScore,
      gaitStabilityScore: snap.gaitStabilityScore,
      reinSymmetryScore: snap.reinSymmetryScore,
      balanceScore: snap.balanceScore,
      objectiveScore: snap.objectiveScore,
      passed,
      summary: passed
        ? '骑手辅助信号清晰连贯，马匹步态转换与空间控向达到本课训练标准。'
        : '部分训练目标尚未完全达成，建议结合缰绳与腿部辅助提示再次练习。',
      obstaclesCleared: snap.obstaclesCleared,
      obstaclesTotal: snap.obstaclesTotal,
    };

    TrainingStorage.appendRecord(record);
    globalEventBus.emit('training:lessonFinished', {
      lessonId: lesson.id,
      passed,
    });

    return record;
  }
}
