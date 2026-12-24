import React from "react";
import { Composition, registerRoot } from "remotion";
import Video, { config } from "@video";

const { fps = 30, width = 1920, height = 1080 } = config || {};

registerRoot(() => (
  <Composition id="video" component={Video} fps={fps} width={width} height={height} durationInFrames={1} defaultProps={{}}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Math.ceil(props.duration * fps)) })} />
));
