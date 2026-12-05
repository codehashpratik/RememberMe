import {FadeInDown, FadeOut, LinearTransition, ZoomIn} from 'react-native-reanimated';

// Shared builders keep animations stable while forms and list rows re-render.
export const enter = [0, 35, 70, 105].map(delay =>
  FadeInDown.withInitialValues({opacity: 0, transform: [{translateY: 8}]})
    .delay(delay).duration(210),
);
export const pop = ZoomIn.springify().damping(20).overshootClamping(true);
export const leave = FadeOut.duration(120);
export const reposition = LinearTransition.duration(180);
