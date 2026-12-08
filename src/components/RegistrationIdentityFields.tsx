import React from 'react';
export type RegistrationIdentity={firstName:string;lastName:string;middleName:string;contactNumber:string};
export function RegistrationIdentityFields({role,value,onChange,enrollment=false}:{
 role:'student'|'teacher'|'principal';value:RegistrationIdentity;onChange:(value:RegistrationIdentity)=>void;enrollment?:boolean;
}) {
 const idPrefix = enrollment ? 'teacher-enrollment' : role;
 const fields=[['firstName','First name','given-name'],['lastName','Last name','family-name'],['middleName','Middle name','additional-name'],['contactNumber','Contact number','tel']] as const;
 return <fieldset className={enrollment ? 'rounded-xl border border-slate-200 px-3 pb-3' : 'lq-reg-group'}>
  <legend className={enrollment ? 'px-1 font-bold text-slate-700' : undefined}>Personal information</legend><div className="grid gap-3 sm:grid-cols-2">
  {fields.filter(([key]) => !enrollment || key !== 'contactNumber').map(([key,label,autoComplete])=><div key={key}>
   <label htmlFor={`${idPrefix}-${key}`} className={enrollment ? 'mb-1 block font-bold text-slate-700' : undefined}>{label} {key==='middleName'||key==='contactNumber'?<span className={enrollment ? 'font-normal text-slate-600' : 'font-normal text-slate-300'}>(optional)</span>:null}</label>
   <input id={`${idPrefix}-${key}`} name={key} type={key==='contactNumber'?'tel':'text'} autoComplete={autoComplete} required={key==='firstName'||key==='lastName'} maxLength={key==='contactNumber'?25:50}
    value={value[key]} onChange={event=>onChange({...value,[key]:event.target.value})}
    aria-describedby={key==='contactNumber'?`${role}-contact-help`:undefined}
    className={enrollment
      ? 'min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600'
      : 'w-full rounded-xl border border-[#193B66] bg-[#07172C] px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-400'}/>
  </div>)}
  {!enrollment && <p id={`${role}-contact-help`} className="lq-reg-hint col-span-full">Use your email for verification and password recovery. Adding a contact number does not enable SMS.</p>}</div>
 </fieldset>;
}
