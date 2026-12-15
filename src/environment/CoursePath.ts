import { CheckpointGate, ObstacleData, TrainingLessonId } from '../core/Types';

export interface CourseSetup {
  spawnX: number;
  spawnZ: number;
  spawnHeading: number;
  obstacles: ObstacleData[];
  gates: CheckpointGate[];
}

export function getCourseSetupForLesson(lessonId: TrainingLessonId): CourseSetup {
  const mainJump: ObstacleData = {
    id: 'obs-center-vertical',
    name: '中央单横木障碍',
    position: { x: 0, y: 0, z: -4 },
    rotationY: 0,
    width: 3.4,
    height: 0.9,
    approachRadius: 5.5,
    clearanceHeight: 1.15,
  };

  const secondaryJump: ObstacleData = {
    id: 'obs-north-oxer',
    name: 'C 端组合障碍',
    position: { x: 0, y: 0, z: -13 },
    rotationY: 0,
    width: 3.6,
    height: 1.0,
    approachRadius: 5.5,
    clearanceHeight: 1.25,
  };

  switch (lessonId) {
    case 'lesson-01':
      return {
        spawnX: 0,
        spawnZ: 14,
        spawnHeading: 0,
        obstacles: [mainJump],
        gates: [],
      };
    case 'lesson-02':
      return {
        spawnX: 0,
        spawnZ: 16,
        spawnHeading: 0,
        obstacles: [],
        gates: [
          {
            id: 'g-walk-1',
            label: 'X 点慢步标志',
            position: { x: 0, y: 0, z: 4 },
            radius: 2.2,
            requiredGait: 'WALK',
            reached: false,
          },
          {
            id: 'g-walk-2',
            label: 'C 端停止区',
            position: { x: 0, y: 0, z: -8 },
            radius: 2.4,
            reached: false,
          },
        ],
      };
    case 'lesson-03':
      return {
        spawnX: 0,
        spawnZ: 15,
        spawnHeading: 0,
        obstacles: [],
        gates: [
          {
            id: 'g-turn-left',
            label: 'E 点左转弯点',
            position: { x: -7.5, y: 0, z: 3 },
            radius: 2.4,
            reached: false,
          },
          {
            id: 'g-turn-center',
            label: 'C 端回正点',
            position: { x: 0, y: 0, z: -10 },
            radius: 2.4,
            reached: false,
          },
          {
            id: 'g-turn-right',
            label: 'B 点右转弯点',
            position: { x: 7.5, y: 0, z: 3 },
            radius: 2.4,
            reached: false,
          },
        ],
      };
    case 'lesson-04':
      return {
        spawnX: 0,
        spawnZ: 17,
        spawnHeading: 0,
        obstacles: [],
        gates: [
          {
            id: 'g-trot-1',
            label: '快步进入门',
            position: { x: 0, y: 0, z: 2 },
            radius: 2.5,
            requiredGait: 'TROT',
            reached: false,
          },
          {
            id: 'g-trot-2',
            label: '快步维持门',
            position: { x: 0, y: 0, z: -11 },
            radius: 2.6,
            requiredGait: 'TROT',
            reached: false,
          },
        ],
      };
    case 'lesson-05':
      return {
        spawnX: 0,
        spawnZ: 18,
        spawnHeading: 0,
        obstacles: [],
        gates: [
          {
            id: 'g-canter-1',
            label: '跑步发进门',
            position: { x: 0, y: 0, z: 3 },
            radius: 2.6,
            requiredGait: 'CANTER',
            reached: false,
          },
          {
            id: 'g-canter-2',
            label: '跑步弯道门',
            position: { x: -6.5, y: 0, z: -8 },
            radius: 2.8,
            requiredGait: 'CANTER',
            reached: false,
          },
        ],
      };
    case 'lesson-06':
      return {
        spawnX: 0,
        spawnZ: 17,
        spawnHeading: 0,
        obstacles: [mainJump, secondaryJump],
        gates: [],
      };
  }
}
