import { ProductConfiguration, CONFIGURATOR_MATERIALS } from '@/data/configuratorData';

/**
 * Compact parameter serialization for solid surface configurator.
 * Encodes key architectural dimensions into URL query parameters
 * so mobile devices can hydrate the 3D model with ZERO database dependencies.
 */
export function encodeConfigToUrlParams(config: ProductConfiguration): string {
  const params = new URLSearchParams();

  params.set('p', config.presetId);
  params.set('w', config.width.toString());
  params.set('d', config.depth.toString());
  params.set('t', config.thickness.toString());
  params.set('m', config.materialSlug);

  // Basin & Sink
  if (config.basinModelId) params.set('b', config.basinModelId);
  if (config.basinPlacement) params.set('bp', config.basinPlacement);
  if (config.sinkIntegration) params.set('si', config.sinkIntegration);
  if (config.basinOffsetMm) params.set('bo', config.basinOffsetMm.toString());
  if (config.basinWidthMm) params.set('bw', config.basinWidthMm.toString());
  if (config.basinDepthMm) params.set('bd', config.basinDepthMm.toString());
  if (config.basinHeightMm) params.set('bh', config.basinHeightMm.toString());
  if (config.wdtSlopeAngleDeg) params.set('wsa', config.wdtSlopeAngleDeg.toString());
  if (config.wdtSlopeDirection) params.set('wsd', config.wdtSlopeDirection);
  if (config.drainTypeId) params.set('dr', config.drainTypeId);
  if (config.edgeProfileId) params.set('ep', config.edgeProfileId);

  // Tap
  if (config.tapLocation) params.set('tl', config.tapLocation);
  if (typeof config.tapHoles === 'number') params.set('th', config.tapHoles.toString());
  if (config.tapHoleDiameterMm) params.set('thd', config.tapHoleDiameterMm.toString());

  // Downstands
  if (config.downstands) {
    if (typeof config.downstands.heightMm === 'number') params.set('dh', config.downstands.heightMm.toString());
    const df = [
      config.downstands.front ? '1' : '0',
      config.downstands.left ? '1' : '0',
      config.downstands.right ? '1' : '0',
    ].join('');
    params.set('df', df);
  }

  // Upstands
  if (config.upstands) {
    params.set('ut', config.upstands.type || 'none');
    if (config.upstands.heightMm) params.set('uh', config.upstands.heightMm.toString());
    if (typeof config.upstands.isCoved === 'boolean') params.set('uc', config.upstands.isCoved ? '1' : '0');
    if (config.upstands.backMode) params.set('ubm', config.upstands.backMode);
    if (config.upstands.backLengthMm) params.set('ubl', config.upstands.backLengthMm.toString());
    if (config.upstands.leftMode) params.set('ulm', config.upstands.leftMode);
    if (config.upstands.leftLengthMm) params.set('ull', config.upstands.leftLengthMm.toString());
    if (config.upstands.rightMode) params.set('urm', config.upstands.rightMode);
    if (config.upstands.rightLengthMm) params.set('url', config.upstands.rightLengthMm.toString());
  }

  // Towel Holder
  if (config.towelHolder && config.towelHolder.enabled) {
    params.set('thp', config.towelHolder.position);
    if (config.towelHolder.lengthMm) params.set('thl', config.towelHolder.lengthMm.toString());
    if (config.towelHolder.cornerRadius) params.set('thc', config.towelHolder.cornerRadius.toString());
    if (config.towelHolder.filletMm) params.set('thf', config.towelHolder.filletMm.toString());
  }

  // Corners
  if (config.cornerLeft && config.cornerLeft.type !== 'sharp') {
    params.set('cl', `${config.cornerLeft.type}_${config.cornerLeft.radiusMm || 0}_${config.cornerLeft.chamferMm || 0}_${config.cornerLeft.shiftMm || 0}`);
  }
  if (config.cornerRight && config.cornerRight.type !== 'sharp') {
    params.set('cr', `${config.cornerRight.type}_${config.cornerRight.radiusMm || 0}_${config.cornerRight.chamferMm || 0}_${config.cornerRight.shiftMm || 0}`);
  }

  return params.toString();
}

/**
 * Decodes URL search parameters into a full ProductConfiguration object,
 * merging on top of the preset defaults.
 */
export function decodeUrlParamsToConfig(searchParams: URLSearchParams | { [key: string]: string | undefined }): Partial<ProductConfiguration> | null {
  const getParam = (key: string): string | null => {
    if (searchParams instanceof URLSearchParams) {
      return searchParams.get(key);
    }
    return searchParams[key] || null;
  };

  const presetId = getParam('p') || getParam('preset');
  const widthStr = getParam('w') || getParam('width');
  const depthStr = getParam('d') || getParam('depth');
  const thickStr = getParam('t') || getParam('thickness');
  const matSlug = getParam('m') || getParam('material');

  // If no dimensions are encoded, return null
  if (!widthStr && !presetId) return null;

  const result: Partial<ProductConfiguration> = {};

  if (presetId) result.presetId = presetId;
  if (widthStr) result.width = parseInt(widthStr, 10);
  if (depthStr) result.depth = parseInt(depthStr, 10);
  if (thickStr) result.thickness = parseInt(thickStr, 10) as any;

  if (matSlug) {
    result.materialSlug = matSlug;
    const foundMat = CONFIGURATOR_MATERIALS.find(m => m.slug === matSlug);
    if (foundMat) {
      result.materialName = foundMat.name;
      result.materialHex = foundMat.hexColor;
      result.materialFinish = foundMat.finish;
    }
  }

  const basinId = getParam('b');
  if (basinId) result.basinModelId = basinId;

  const basinPlace = getParam('bp');
  if (basinPlace) result.basinPlacement = basinPlace as any;

  const sinkInt = getParam('si');
  if (sinkInt) result.sinkIntegration = sinkInt as any;

  const basinOffset = getParam('bo');
  if (basinOffset) result.basinOffsetMm = parseInt(basinOffset, 10);

  const bw = getParam('bw');
  if (bw) result.basinWidthMm = parseInt(bw, 10);
  const bd = getParam('bd');
  if (bd) result.basinDepthMm = parseInt(bd, 10);
  const bh = getParam('bh');
  if (bh) result.basinHeightMm = parseInt(bh, 10);

  const wsa = getParam('wsa');
  if (wsa) result.wdtSlopeAngleDeg = parseFloat(wsa);
  const wsd = getParam('wsd');
  if (wsd) result.wdtSlopeDirection = wsd as any;

  const dr = getParam('dr');
  if (dr) result.drainTypeId = dr;
  const ep = getParam('ep');
  if (ep) result.edgeProfileId = ep as any;

  const tapLoc = getParam('tl');
  if (tapLoc) result.tapLocation = tapLoc as any;

  const tapH = getParam('th');
  if (tapH) result.tapHoles = parseInt(tapH, 10) as any;

  const thd = getParam('thd');
  if (thd) result.tapHoleDiameterMm = parseInt(thd, 10);

  // Downstands
  const downstandH = getParam('dh');
  const downstandSides = getParam('df');
  if (downstandH !== null || downstandSides) {
    const front = downstandSides ? downstandSides[0] === '1' : true;
    const left = downstandSides ? downstandSides[1] === '1' : true;
    const right = downstandSides ? downstandSides[2] === '1' : true;
    const heightMm = downstandH !== null ? parseInt(downstandH, 10) : 150;
    result.downstands = {
      front,
      left,
      right,
      heightMm,
    };
    result.frontApronHeight = front ? heightMm : 0;
    result.hasLeftApron = left;
    result.hasRightApron = right;
  }

  // Upstands
  const upstandType = getParam('ut');
  const upstandH = getParam('uh');
  if (upstandType) {
    const heightMm = upstandH ? parseInt(upstandH, 10) : 100;
    const isCoved = getParam('uc') !== '0';
    const backMode = (getParam('ubm') as any) || (upstandType === 'none' ? 'none' : 'full');
    const backLengthMm = parseInt(getParam('ubl') || '', 10) || result.width || 1200;
    const leftMode = (getParam('ulm') as any) || 'none';
    const leftLengthMm = parseInt(getParam('ull') || '', 10) || 0;
    const rightMode = (getParam('urm') as any) || 'none';
    const rightLengthMm = parseInt(getParam('url') || '', 10) || 0;
    result.upstands = {
      type: upstandType as any,
      heightMm,
      isCoved,
      backMode,
      backLengthMm,
      leftMode,
      leftLengthMm,
      rightMode,
      rightLengthMm,
    };
    result.rearUpstandHeight = backMode !== 'none' ? heightMm : 0;
    result.hasLeftUpstand = leftMode !== 'none';
    result.hasRightUpstand = rightMode !== 'none';
    result.isCovedUpstand = isCoved;
  }

  // Corners
  const cl = getParam('cl');
  if (cl) {
    const [type, rad, cham, shift] = cl.split('_');
    result.cornerLeft = {
      type: (type as any) || 'sharp',
      radiusMm: parseInt(rad || '0', 10) || 0,
      chamferMm: parseInt(cham || '0', 10) || 0,
      shiftMm: parseInt(shift || '0', 10) || 0,
    };
  }
  const cr = getParam('cr');
  if (cr) {
    const [type, rad, cham, shift] = cr.split('_');
    result.cornerRight = {
      type: (type as any) || 'sharp',
      radiusMm: parseInt(rad || '0', 10) || 0,
      chamferMm: parseInt(cham || '0', 10) || 0,
      shiftMm: parseInt(shift || '0', 10) || 0,
    };
  }

  // Towel Holder
  const thp = getParam('thp');
  if (thp) {
    result.towelHolder = {
      enabled: true,
      position: thp as any,
      lengthMm: parseInt(getParam('thl') || '350', 10),
      cornerRadius: parseInt(getParam('thc') || '10', 10),
      filletMm: parseInt(getParam('thf') || '10', 10),
    };
  }

  return result;
}
