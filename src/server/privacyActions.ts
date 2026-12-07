import { NOTICE_VERSION, PREVIOUS_NOTICE_VERSION } from '../data/noticeVersion.js';

export type PrivacyRpc = (name: string, args?: Record<string,unknown>) => Promise<unknown>;
// An export uses exactly the same authorized report as the screen. No arbitrary query/table access.
export async function privacyAction(body: unknown, rpc: PrivacyRpc): Promise<unknown> {
  if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid request');
  const b=body as Record<string,unknown>;
  const allowed:Record<string,string[]>={board:['action','grade'],visibility:['action','visible'],report:['action','studentId'],export:['action','studentId'],monthlyReport:['action','period','kind','grade','section'],principalReport:['action','period','kind','grade'],summary:['action'],bootstrap:['action'],noticeStatus:['action','version'],acknowledgeNotice:['action','version','termsAccepted']};
  const action=String(b.action);if(!allowed[action]||Object.keys(b).some(k=>!allowed[action].includes(k)))throw Error('Invalid request');
  if(action==='monthlyReport'||action==='principalReport'){
    const kinds=action==='principalReport'?['all','games','activities']:['games','activities'];
    if(typeof b.period!=='string'||!/^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$/.test(b.period)||!kinds.includes(String(b.kind)))throw Error('Invalid report period');
    if(b.grade!==null&&b.grade!==undefined&&(!Number.isInteger(b.grade)||Number(b.grade)<7||Number(b.grade)>10))throw Error('Invalid grade');
    if(action==='principalReport')return rpc('principal_monthly_report',{p_period:b.period,p_kind:b.kind,p_grade:b.grade??null});
    if(b.section!==null&&b.section!==undefined&&(typeof b.section!=='string'||b.section.length>100))throw Error('Invalid section');
    return rpc('privacy_monthly_report',{p_period:b.period,p_kind:b.kind,p_grade:b.grade??null,p_section:typeof b.section==='string'?b.section.trim()||null:null});
  }
  if (action === 'noticeStatus') {
    if (b.version === undefined) return rpc('privacy_notice_status');
    if (b.version !== NOTICE_VERSION && b.version !== PREVIOUS_NOTICE_VERSION) throw Error('Invalid notice version');
    return rpc('privacy_notice_status', { p_version: b.version });
  }
  if(action==='acknowledgeNotice'){
    if((b.version !== NOTICE_VERSION && b.version !== PREVIOUS_NOTICE_VERSION)||typeof b.termsAccepted!=='boolean')throw Error('Invalid acknowledgement');
    return rpc('privacy_acknowledge_notice',{p_version:b.version,p_terms:b.termsAccepted});
  }
  if(action==='board'){
    if(b.grade!==undefined&&(!Number.isInteger(b.grade)||Number(b.grade)<7||Number(b.grade)>10))throw Error('Invalid grade');
    return rpc('privacy_grade_board',{p_grade:b.grade??null});
  }
  if(action==='visibility'){
    if(typeof b.visible!=='boolean')throw Error('Invalid preference');
    return rpc('privacy_set_board_visibility',{p_visible:b.visible});
  }
  if(action==='report'||action==='export'){
    if(typeof b.studentId!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(b.studentId))throw Error('Invalid record');
    return rpc('privacy_individual_report',{p_student:b.studentId});
  }
  return rpc(action==='summary'?'privacy_admin_summary':'privacy_bootstrap');
}
