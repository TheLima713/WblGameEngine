#version 300 es

precision highp float;

uniform sampler2D uTexture;
uniform mediump sampler2DArray uTextureArray;

in vec4 vPos;
in vec2 vUV;
in vec4 vNormal;
in vec2 vUVStart;
in vec2 vUVScale;

in vec4 vCol;
in float vType;
in float vRadius;
in float vBorder;
in float vEmission;
in float vTextureIndex;

out vec4 fragColor;

void main() {
    vec2 mappedUV = mix(vUVStart,vUVStart + vUVScale,vUV);

    // tri
    if(vType == 0.0) {
        if(vUV.x + vUV.y > 1.0) discard;
        if(vBorder > 0.0) {
            if(vUV.x > vBorder && vUV.y > vBorder && vUV.x + vUV.y < 1.0 - vBorder) discard;
        }
    }
    // quad
    if(vType == 1.0) {
        if(vBorder > 0.0 && vRadius <= 0.0) {
            if(vUV.x > vBorder && vUV.y > vBorder && vUV.x < 1.0 - vBorder && vUV.y < 1.0 - vBorder) discard;
        }
        if(vRadius > 0.0) {
            vec2 norm = vUV * 2.0 - 1.0;
            vec2 margin = abs(norm) + vec2(vRadius);
            vec2 overshoot = fract(margin);// - vec2(1.0);
            if(margin.x > 1.0 && margin.y > 1.0) {
                if(length(overshoot) > vRadius) discard;
                if(vBorder > 0.0 && length(overshoot) < vRadius - vBorder) discard;
            }
            else if(vBorder > 0.0) {
                if(overshoot.x < vRadius - vBorder) discard;
                if(overshoot.y < vRadius - vBorder) discard;
                if(margin.x < 1.0 && margin.y < 1.0) discard;
            }
        }
    }
    // circle
    if(vType == 2.0) {
        vec2 norm = vUV * 2.0 - 1.0;
        if(length(norm) > 1.0) discard;
        if(vBorder > 0.0) {
            if(length(norm) < 1.0 - vBorder) discard;
        }
    }
    //textured quad
    fragColor = vCol;
    if(vTextureIndex>=0.0) fragColor = texture(uTextureArray,vec3(mappedUV,vTextureIndex));
    

    fragColor.xyz *= vNormal.z;
    //fragColor = vec4(mappedUV,0.0,1.0);
    //fragColor = vec4(vNormal.xyz,1.0);
    //fragColor = vec4(vec3(vPos.z),1.0);
}