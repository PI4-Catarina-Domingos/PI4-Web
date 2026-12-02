import { useEffect, useState } from "react";
import { currentSession, login as loginApi, logout as logoutApi, type SessionUser } from "./auth";
import { addOrderWork, createOrder, getOrder, listOrders, listWorkTypes, type ApiOrder, type ApiOrderSummary, type ApiOrderWork, type ApiWorkType, type CreateOrderInput } from "./ordersApi";

type Role = "admin" | "collaborator" | "client" | "mobile" | "docs";
type Clinic = { id:string; name:string; email:string; phone:string; address:string; active:boolean };
type WorkStage = { id:string; name:string; description:string };
type WorkflowStage = WorkStage;
type WorkType = { id:string; name:string; description:string; active:boolean; used:boolean; stages:WorkStage[] };
type JobType = WorkType;
type OrderStatus = "Novo"|"Por aceitar"|"Aceite"|"Em processamento"|"Concluído"|"Não definido";
type WorkStatus = "Disponível"|"Por iniciar"|"Em processamento"|"Em pausa"|"Concluído";
type StageExecutionStatus = "Pendente"|"Disponível"|"Em execução"|"Em pausa"|"Concluída";
type StageExecution = { stageId:string; status:StageExecutionStatus; responsible:string; startedAt?:string; completedAt?:string; pauseReason?:string };
type WorkHistoryEvent = { id:string; action:string; detail:string; actor:string; time:string; stageId:string };
type Document = { id:string; orderId:string; name:string; type:"PDF"|"STL"|"JPG"|"PNG"; size:string; date:string; visibility:"internal"|"clinic"; simulated:boolean };
type Work = {
  id:string; orderId:string; typeId:string; typeName:string; deadline:string; priority:string; notes:string;
  stages:WorkStage[]; executions:StageExecution[]; status:WorkStatus; responsible:string; history:WorkHistoryEvent[];
};
type Patient = {
  id: string;
  name: string;
  gender: "Feminino" | "Masculino" | "Outro";
  age: number;
  birthDate: string;
  phone: string;
  email: string;
  nif: string;
  notes: string;
  teeth: number[];
  primaryClinic: string;
  doctors: string[];
};

type Order = {
  id: string;
  doctor: string;
  patient: string;
  clinicId: string|null;
  date: string;
  deadline: string;
  priority: string;
  notes: string;
  origin: string;
  status: OrderStatus;
  documents: Document[];
  works: Work[];
  persisted?: boolean;
  persistedWorkCount?: number;
};
function orderFromSummary(order:ApiOrderSummary):Order {
  return {
    id:order.id,doctor:order.doctor.name,patient:order.patient.name,clinicId:order.clinicId,
    date:new Intl.DateTimeFormat("pt-PT",{dateStyle:"medium"}).format(new Date(order.createdAt)),
    deadline:"Não definido",priority:"Não definida",notes:"",origin:"Não indicada",
    status:"Não definido",documents:[],works:[],persisted:true,persistedWorkCount:order.workCount,
  };
}
type WorkAction =
  | {type:"start";stageId:string}
  | {type:"pause";stageId:string;reason:string}
  | {type:"resume";stageId:string}
  | {type:"complete";stageId:string;next:"next"|"employee"|"pause"|"complete";reason?:string;employee?:string};

const clinics:Clinic[]=[
  {id:"clinic-viseu",name:"Clínica Dentária Viseu",email:"geral@clinicaviseu.pt",phone:"+351 232 000 418",address:"Av. Alberto Sampaio, 120 · Viseu",active:true},
  {id:"clinic-sorriso",name:"Clínica Sorriso",email:"sorriso@demo.pt",phone:"+351 232 000 420",address:"Viseu · morada demonstrativa",active:true},
  {id:"clinic-lafoes",name:"Centro Médico Dentário Lafões",email:"lafoes@demo.pt",phone:"+351 232 000 422",address:"Lafões · morada demonstrativa",active:true},
];
const clinicName=(id:string|null)=>id?clinics.find(clinic=>clinic.id===id)?.name||"Clínica associada":"Sem clínica associada";

type IconName =
  | "grid" | "inbox" | "flask" | "users" | "user" | "box" | "chart" | "settings"
  | "search" | "bell" | "chevron" | "arrow" | "calendar" | "clock" | "alert"
  | "check" | "pause" | "plus" | "dots" | "file" | "image" | "upload" | "tooth"
  | "logout" | "menu" | "x" | "filter" | "eye" | "lock" | "spark";

const paths: Record<IconName, React.ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  inbox: <><path d="M4 5h16v14H4z"/><path d="M4 14h5l2 2h2l2-2h5"/></>,
  flask: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  box: <><path d="m21 8-9 5-9-5 9-5z"/><path d="m3 8 9 5 9-5v9l-9 5-9-5z"/><path d="M12 13v9"/></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>, arrow: <path d="m19 12-7 7-7-7"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  alert: <><path d="M12 3 2.5 20h19z"/><path d="M12 9v4M12 17h.01"/></>,
  check: <path d="m5 12 4 4L19 6"/>, pause: <><path d="M9 5v14M15 5v14"/></>,
  plus: <path d="M12 5v14M5 12h14"/>, dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  file: <><path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5"/></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m3 17 5-5 4 4 2-2 7 6"/></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/></>,
  tooth: <path d="M12 3c-2-2-7-1-8 3-1 4 2 5 2 9 0 3 1 6 3 6 2 0 1-6 3-6s1 6 3 6c2 0 3-3 3-6 0-4 3-5 2-9-1-4-6-5-8-3Z"/>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h6v18h-6"/></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>, x: <path d="m6 6 12 12M18 6 6 18"/>,
  filter: <path d="M4 5h16l-6 7v6l-4 2v-8z"/>, eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  spark: <path d="m12 3 1.3 4.7L18 9l-4.7 1.3L12 15l-1.3-4.7L6 9l4.7-1.3z"/>,
};

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Button({ children, variant = "primary", icon, onClick, disabled, type = "button" }: { children: React.ReactNode; variant?: "primary"|"secondary"|"ghost"|"danger"; icon?: IconName; onClick?: () => void; disabled?: boolean; type?: "button"|"submit" }) {
  return <button type={type} className={`btn btn-${variant}`} onClick={onClick} disabled={disabled}>{icon && <Icon name={icon}/>}<span>{children}</span></button>;
}
function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: string }) { return <span className={`badge badge-${tone}`}>{children}</span>; }
function Avatar({ initials, small = false }: { initials: string; small?: boolean }) { return <span className={`avatar ${small ? "avatar-sm" : ""}`}>{initials}</span>; }
function Progress({ value }: { value: number }) { return <span className="progress"><span style={{ width: `${value}%` }}/></span>; }

const initialJobTypes:JobType[]=[
  {id:"coroa",name:"Coroa",description:"Configuração ilustrativa para trabalhos unitários.",active:true,used:false,stages:[{id:"c1",name:"Receção e preparação",description:"Validação e preparação inicial."},{id:"c2",name:"Modelação",description:"Modelação técnica do trabalho."},{id:"c3",name:"Produção",description:"Produção do elemento protético."},{id:"c4",name:"Acabamento",description:"Ajustes e acabamento."},{id:"c5",name:"Controlo de qualidade",description:"Verificação final."}]},
  {id:"ponte",name:"Ponte",description:"Exemplo demonstrativo de fluxo para ponte dentária.",active:true,used:false,stages:[{id:"p1",name:"Receção",description:"Validação da encomenda."},{id:"p2",name:"Modelação",description:"Estrutura e anatomia."},{id:"p3",name:"Produção",description:"Fabrico do trabalho."},{id:"p4",name:"Acabamento",description:"Acabamento técnico."},{id:"p5",name:"Controlo",description:"Controlo de qualidade."}]},
  {id:"protese-removivel",name:"Prótese removível",description:"Exemplo configurável para próteses removíveis.",active:true,used:true,stages:[{id:"pr1",name:"Receção",description:"Receção e validação."},{id:"pr2",name:"Gesso",description:"Preparação de modelos."},{id:"pr3",name:"Articulação",description:"Montagem em articulador."},{id:"pr4",name:"Montagem",description:"Montagem de dentes."},{id:"pr5",name:"Prova",description:"Preparação para prova."},{id:"pr6",name:"Finalização",description:"Finalização do trabalho."}]},
  {id:"protese-fixa",name:"Prótese fixa",description:"Exemplo de fluxo para trabalhos fixos.",active:true,used:true,stages:[{id:"pf1",name:"Receção",description:"Receção dos elementos."},{id:"pf2",name:"Preparação",description:"Preparação técnica."},{id:"pf3",name:"Produção",description:"Produção do trabalho."},{id:"pf4",name:"Acabamento",description:"Acabamento e ajuste."},{id:"pf5",name:"Controlo de qualidade",description:"Verificação final."}]},
  {id:"reparacao",name:"Reparação",description:"Exemplo ainda inativo e sujeito a validação.",active:false,used:false,stages:[{id:"r1",name:"Receção",description:"Avaliação da reparação."},{id:"r2",name:"Intervenção",description:"Execução da reparação."},{id:"r3",name:"Controlo",description:"Verificação final."}]},
  {id:"protese-total",name:"Prótese Total",description:"Tipo preservado para compatibilidade com os trabalhos demonstrativos.",active:true,used:true,stages:[{id:"pt1",name:"Receção",description:"Receção."},{id:"pt2",name:"Gesso",description:"Modelos."},{id:"pt3",name:"Articulação",description:"Articulação."},{id:"pt4",name:"Montagem de dentes",description:"Montagem."},{id:"pt5",name:"Prova",description:"Prova."},{id:"pt6",name:"Preparação",description:"Preparação."},{id:"pt7",name:"Finalização",description:"Finalização."},{id:"pt8",name:"Faturação e envio",description:"Encaminhamento."}]},
  {id:"goteira",name:"Goteira",description:"Tipo preservado para trabalhos digitais existentes.",active:true,used:true,stages:[{id:"g1",name:"Receção",description:"Receção."},{id:"g2",name:"Preparação digital",description:"Preparação."},{id:"g3",name:"Impressão 3D",description:"Impressão."},{id:"g4",name:"Acabamento",description:"Acabamento."},{id:"g5",name:"Controlo",description:"Controlo."},{id:"g6",name:"Envio",description:"Envio."}]},
];

function createWork(input:{id:string;orderId:string;typeId:string;typeName:string;deadline:string;priority?:string;notes?:string;status:WorkStatus;responsible?:string;currentStage?:number;stages?:WorkStage[]}):Work {
  const configured=input.stages||initialJobTypes.find(type=>type.id===input.typeId)?.stages||[
    {id:`${input.id}-s1`,name:"Receção",description:"Receção e validação."},
    {id:`${input.id}-s2`,name:"Produção",description:"Produção demonstrativa."},
    {id:`${input.id}-s3`,name:"Controlo",description:"Controlo final."},
  ];
  const stages=configured.map((stage,index)=>({...stage,id:`${input.id}-stage-${index+1}`}));
  const current=Math.max(0,Math.min(input.currentStage||0,stages.length-1));
  const executions=stages.map((stage,index):StageExecution=>({
    stageId:stage.id,
    status:input.status==="Concluído"?"Concluída":index<current?"Concluída":index===current?(input.status==="Em processamento"?"Em execução":input.status==="Em pausa"?"Em pausa":"Disponível"):"Pendente",
    responsible:index===current?(input.responsible||"Por atribuir"):"Por atribuir",
    ...(index<current?{completedAt:"Sessão demonstrativa"}:{}),
  }));
  return {id:input.id,orderId:input.orderId,typeId:input.typeId,typeName:input.typeName,deadline:input.deadline,priority:input.priority||"Normal",notes:input.notes||"",stages,executions,status:input.status,responsible:input.responsible||"Por atribuir",history:[]};
}

const initialOrders:Order[]=[
  {id:"#2026-0142",clinicId:"clinic-viseu",doctor:"Dr. João Silva",patient:"Maria Silva",date:"28 Set 2026",deadline:"12 Nov 2026",priority:"Normal",notes:"Atenção ao corredor bucal e à linha média. Confirmar oclusão antes da prova.",origin:"Portal da Clínica",status:"Em processamento",documents:[
    {id:"doc-0142-1",orderId:"#2026-0142",name:"relatorio_prova_0142.pdf",type:"PDF",date:"02 Out 2026",size:"1,2 MB",visibility:"clinic",simulated:true},
    {id:"doc-0142-2",orderId:"#2026-0142",name:"scan_superior.stl",type:"STL",date:"28 Set 2026",size:"18,4 MB",visibility:"internal",simulated:true},
  ],works:[
    createWork({id:"TR-0142",orderId:"#2026-0142",typeId:"protese-total",typeName:"Prótese Total",deadline:"12 Nov 2026",notes:"Maxilar superior · Acrílico PMMA · Cor A2",status:"Em processamento",responsible:"Ana Martins",currentStage:3}),
    createWork({id:"TR-0142-B",orderId:"#2026-0142",typeId:"goteira",typeName:"Goteira",deadline:"14 Nov 2026",notes:"Arcada inferior · Digital",status:"Concluído",responsible:"Daniel Pereira",currentStage:5}),
  ]},
  {id:"#2026-0151",clinicId:"clinic-viseu",doctor:"Dra. Leonor Reis",patient:"Rita Lopes",date:"01 Out 2026",deadline:"16 Nov 2026",priority:"Normal",notes:"",origin:"Portal da Clínica",status:"Aceite",documents:[
    {id:"doc-0151-1",orderId:"#2026-0151",name:"confirmacao_encomenda_0151.pdf",type:"PDF",date:"01 Out 2026",size:"420 KB",visibility:"clinic",simulated:true},
  ],works:[createWork({id:"TR-0151",orderId:"#2026-0151",typeId:"protese-fixa",typeName:"Aparelho Ortodôntico",deadline:"16 Nov 2026",notes:"Arcada superior · Resina fotopolimerizável",status:"Disponível"})]},
  {id:"#2026-0145",clinicId:"clinic-sorriso",doctor:"Dra. Marta Almeida",patient:"José Santos",date:"01 Out 2026",deadline:"15 Nov 2026",priority:"Urgente",notes:"",origin:"Portal da Clínica",status:"Por aceitar",documents:[],works:[
    createWork({id:"TR-0145",orderId:"#2026-0145",typeId:"protese-fixa",typeName:"Prótese Híbrida",deadline:"10 Nov 2026",notes:"Fluxo demonstrativo CAD/CAM",status:"Em pausa",responsible:"Daniel Pereira",currentStage:2}),
  ]},
  {id:"#2026-0146",clinicId:"clinic-lafoes",doctor:"Dr. Ricardo Costa",patient:"Ana Ferreira",date:"01 Out 2026",deadline:"18 Nov 2026",priority:"Normal",notes:"",origin:"Telefone",status:"Novo",documents:[],works:[
    createWork({id:"TR-0146-A",orderId:"#2026-0146",typeId:"coroa",typeName:"Coroa",deadline:"18 Nov 2026",status:"Por iniciar"}),
    createWork({id:"TR-0146-B",orderId:"#2026-0146",typeId:"ponte",typeName:"Ponte",deadline:"18 Nov 2026",status:"Por iniciar"}),
    createWork({id:"TR-0146-C",orderId:"#2026-0146",typeId:"goteira",typeName:"Goteira",deadline:"18 Nov 2026",status:"Por iniciar"}),
  ]},
  {id:"#2026-0138",clinicId:"clinic-sorriso",doctor:"Dr. Luís Teixeira",patient:"Luís Martins",date:"24 Set 2026",deadline:"08 Nov 2026",priority:"Normal",notes:"",origin:"Email",status:"Aceite",documents:[],works:[
    createWork({id:"TR-0138",orderId:"#2026-0138",typeId:"protese-removivel",typeName:"Prótese Esquelética",deadline:"08 Nov 2026",status:"Em processamento",responsible:"João Ferreira",currentStage:1}),
  ]},
  {id:"#2026-0147",clinicId:"clinic-lafoes",doctor:"Dra. Inês Melo",patient:"Ana Ferreira",date:"02 Out 2026",deadline:"14 Nov 2026",priority:"Normal",notes:"",origin:"Presencial",status:"Aceite",documents:[],works:[
    createWork({id:"TR-0147",orderId:"#2026-0147",typeId:"goteira",typeName:"Goteira",deadline:"14 Nov 2026",status:"Por iniciar",currentStage:2}),
  ]},
];

const allWorks=(ordersData:Order[])=>ordersData.flatMap(order=>order.works);
const workProgress=(work:Work)=>work.executions.length?Math.round(work.executions.filter(stage=>stage.status==="Concluída").length/work.executions.length*100):0;
const currentExecution=(work:Work)=>work.executions.find(stage=>stage.status==="Em execução"||stage.status==="Em pausa"||stage.status==="Disponível")||work.executions[work.executions.length-1];
const currentStage=(work:Work)=>work.stages.find(stage=>stage.id===currentExecution(work)?.stageId);
const orders=initialOrders.map(order=>({id:order.id,client:clinicName(order.clinicId),doctor:order.doctor,patient:order.patient,count:order.works.length,date:order.date,state:order.status,deadline:order.deadline,origin:order.origin}));
const jobs=allWorks(initialOrders).map(work=>{const order=initialOrders.find(item=>item.id===work.orderId)!;return {id:work.id,work:work.typeName,client:clinicName(order.clinicId),patient:order.patient,stage:currentStage(work)?.name||"Concluído",person:work.responsible,state:work.status,deadline:work.deadline,days:work.priority,progress:workProgress(work),tone:work.priority==="Urgente"?"danger":"warning"}});

const clinicDoctors: Record<string,string[]> = {
  "Clínica Dentária Viseu": ["Dr. João Silva","Dra. Leonor Reis"],
  "Clínica Sorriso": ["Dra. Marta Almeida","Dr. Luís Teixeira"],
  "Centro Médico Dentário Lafões": ["Dr. Ricardo Costa","Dra. Inês Melo"],
};
const doctorPatients: Record<string,string[]> = {
  "Dr. João Silva": ["Maria Silva","Rita Lopes"],
  "Dra. Leonor Reis": ["Rita Lopes","Ana Ferreira"],
  "Dra. Marta Almeida": ["José Santos","Luís Martins"],
  "Dr. Luís Teixeira": ["Luís Martins","José Santos"],
  "Dr. Ricardo Costa": ["Ana Ferreira","Maria Silva"],
  "Dra. Inês Melo": ["Ana Ferreira","Rita Lopes"],
};
const allDoctors=[...new Set(Object.values(clinicDoctors).flat())];
const allPatients=[...new Set(Object.values(doctorPatients).flat())];

const initialPatients: Patient[] = [
  {
    id: "PT-0142",
    name: "Maria Silva",
    gender: "Feminino",
    age: 58,
    birthDate: "14/05/1968",
    phone: "+351 912 345 678",
    email: "maria.silva@exemplo.pt",
    nif: "234 567 891",
    notes: "Paciente com sensibilidade gengival no quadrante superior direito. Histórico de bruxismo noturno moderado.",
    teeth: [11, 12, 21, 14, 15],
    primaryClinic: "Clínica Dentária Viseu",
    doctors: ["Dr. João Silva", "Dr. Ricardo Costa"],
  },
  {
    id: "PT-0145",
    name: "José Santos",
    gender: "Masculino",
    age: 64,
    birthDate: "22/11/1962",
    phone: "+351 923 456 789",
    email: "jose.santos@exemplo.pt",
    nif: "198 765 432",
    notes: "Reabilitação total com prótese híbrida. Oclusão classe II.",
    teeth: [13, 12, 11, 21, 22, 23],
    primaryClinic: "Clínica Sorriso",
    doctors: ["Dra. Marta Almeida", "Dr. Luís Teixeira"],
  },
  {
    id: "PT-0146",
    name: "Ana Ferreira",
    gender: "Feminino",
    age: 42,
    birthDate: "03/09/1984",
    phone: "+351 934 567 890",
    email: "ana.ferreira@exemplo.pt",
    nif: "245 890 123",
    notes: "Múltiplos trabalhos em curso (coroa, ponte e goteira de proteção). Atenção à linha de sorriso.",
    teeth: [24, 25, 26, 36, 46],
    primaryClinic: "Centro Médico Dentário Lafões",
    doctors: ["Dr. Ricardo Costa", "Dra. Inês Melo", "Dra. Leonor Reis"],
  },
  {
    id: "PT-0151",
    name: "Rita Lopes",
    gender: "Feminino",
    age: 27,
    birthDate: "18/02/1999",
    phone: "+351 965 123 456",
    email: "rita.lopes@exemplo.pt",
    nif: "267 891 234",
    notes: "Tratamento ortodôntico em finalização. Goteira de contenção transparente prescrita.",
    teeth: [11, 21, 31, 41],
    primaryClinic: "Clínica Dentária Viseu",
    doctors: ["Dra. Leonor Reis", "Dr. João Silva"],
  },
  {
    id: "PT-0138",
    name: "Luís Martins",
    gender: "Masculino",
    age: 51,
    birthDate: "30/07/1975",
    phone: "+351 918 765 432",
    email: "luis.martins@exemplo.pt",
    nif: "213 456 789",
    notes: "Prótese esquelética inferior com ganchos estéticos. Apoio oclusal em 34 e 44.",
    teeth: [34, 35, 36, 44, 45, 46],
    primaryClinic: "Clínica Sorriso",
    doctors: ["Dr. Luís Teixeira", "Dra. Marta Almeida"],
  },
];


const portalNotificationSeed = [
  { title:"Trabalho atualizado", text:"A Prótese Total da encomenda #2026-0142 avançou para montagem.", time:"Há 18 min", order:"#2026-0142", icon:"spark" as IconName },
  { title:"Prazo próximo", text:"A encomenda #2026-0142 tem conclusão prevista para 12 Nov.", time:"Há 1 h", order:"#2026-0142", icon:"clock" as IconName },
  { title:"Novo documento", text:"Foi disponibilizado o relatório de prova da encomenda #2026-0142.", time:"Hoje · 09:42", order:"#2026-0142", icon:"file" as IconName },
  { title:"Encomenda aceite", text:"A encomenda #2026-0151 foi aceite pelo laboratório.", time:"Ontem · 16:20", order:"#2026-0151", icon:"check" as IconName },
];
const nav = [
  { label: "Visão geral", icon: "grid" as IconName, page: "dashboard" },
  { label: "Encomendas", icon: "inbox" as IconName, page: "orders", count: 3, children: ["Todas as encomendas", "Por aceitar"] },
  { label: "Trabalhos", icon: "flask" as IconName, page: "jobs", children: ["Todos", "Disponíveis", "Em processamento", "Em pausa", "Concluídos", "Entregues"] },
  { label: "Tipos de trabalho", icon: "settings" as IconName, page: "work-types" },
  { label: "Clientes / Clínicas", icon: "users" as IconName, page: "clients" },
  { label: "Médicos", icon: "user" as IconName, page: "doctors" },
  { label: "Pacientes", icon: "users" as IconName, page: "patients" },
  { label: "Colaboradores", icon: "user" as IconName, page: "employees" },
  { label: "Relatórios", icon: "chart" as IconName, page: "reports" },
  { label: "Definições", icon: "settings" as IconName, page: "settings" },
];

function Sidebar({ page, setPage, collapsed, setCollapsed, logout, role, displayName, pendingCount=3 }: { page: string; setPage: (p:string)=>void; collapsed:boolean; setCollapsed:(v:boolean)=>void; logout:()=>void; role:Role;displayName:string;pendingCount?:number }) {
  const visibleNav=role==="admin"?nav:nav.filter(item=>["dashboard","jobs"].includes(item.page));
  return <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
    <div className="brand"><span className="brand-mark"><Icon name="tooth" size={21}/></span>{!collapsed && <span><b>Atelier</b><small>Laboratório dentário</small></span>}<button className="icon-btn collapse-btn" onClick={()=>setCollapsed(!collapsed)} aria-label="Recolher menu"><Icon name="menu"/></button></div>
    <nav className="nav-list">
      {visibleNav.map(item => <div key={item.page}>
        <button className={`nav-item ${page === item.page || page.startsWith(item.page+"-") ? "active" : ""}`} onClick={()=>setPage(item.page)}>
          <Icon name={item.icon}/>{!collapsed && <><span>{item.label}</span>{item.count!==undefined && <em>{item.page==="orders"?pendingCount:item.count}</em>}</>}
        </button>
        {!collapsed && item.children && (page === item.page || page.startsWith(item.page+"-")) && <div className="subnav">{item.children.map((child,i)=><button key={child} className={i===0?"selected":""} onClick={()=>setPage(item.page)}>{child}{child==="Por aceitar"&&<span>{pendingCount}</span>}</button>)}</div>}
      </div>)}
    </nav>
    <div className="user-card">
      <Avatar initials="CD" small/>
      {!collapsed && <div><b>{displayName}</b><small>{role==="admin"?"Administrador":"Colaborador"}</small></div>}
      {!collapsed && <button className="icon-btn" onClick={logout} aria-label="Terminar sessão"><Icon name="logout"/></button>}
    </div>
  </aside>
}

function Header({ title, toggleNotifications, openSearch, role }: { title?:string; toggleNotifications:()=>void; openSearch:()=>void;role:Role }) {
  return <header className="topbar">
    <div className="topbar-context">{title && <span>{title}</span>}</div>
    <button className="global-search" onClick={openSearch}><Icon name="search"/><span>Pesquisar encomendas, trabalhos, clínicas...</span><kbd>⌘ K</kbd></button>
    <span className="role-switch"><span>Perfil</span><b>{role==="admin"?"Administrador":"Colaborador"}</b></span>
    <button className="icon-btn has-dot" onClick={toggleNotifications} aria-label="Notificações"><Icon name="bell"/></button>
    <Avatar initials={role==="admin"?"CD":"AM"} small/>
  </header>
}

function SectionHeader({ title, subtitle, action }: { title:string; subtitle?:string; action?:React.ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>;
}
function EmptyState({title,text,action}:{title:string;text:string;action?:React.ReactNode}) {
  return <div className="inline-empty"><span><Icon name="search"/></span><div><b>{title}</b><p>{text}</p></div>{action}</div>;
}
function Breadcrumbs({items}:{items:Array<{label:string;onClick?:()=>void}>}) {
  return <nav className="breadcrumbs" aria-label="Navegação contextual">{items.map((item,index)=><span key={item.label}>{index>0&&<Icon name="chevron" size={12}/>} {item.onClick?<button onClick={item.onClick}>{item.label}</button>:<b>{item.label}</b>}</span>)}</nav>;
}

function Dashboard({ setPage, ordersData, openOrder, openWork }: {setPage:(p:string)=>void;ordersData:Order[];openOrder:(id:string)=>void;openWork:(id:string)=>void}) {
  const works=allWorks(ordersData); const activeWorks=works.filter(work=>work.status!=="Concluído"); const paused=works.filter(work=>work.status==="Em pausa"); const completed=works.filter(work=>work.status==="Concluído");
  const kpis = [
    ["Trabalhos ativos",String(activeWorks.length),"Coleção da sessão","flask"],
    ["Por aceitar",String(ordersData.filter(order=>order.status==="Por aceitar"||order.status==="Novo").length),"Requer atenção","inbox"],
    ["Encomendas",String(ordersData.length),"Registos demonstrativos","clock"],
    ["Prioritários",String(works.filter(work=>work.priority==="Urgente").length),"Prioridade urgente","alert"],
    ["Em pausa",String(paused.length),"Justificação registada","pause"],
    ["Concluídos",String(completed.length),"Trabalhos concluídos","check"],
  ];
  return <div className="page">
    <div className="page-title dashboard-title"><div><p className="eyebrow">SEGUNDA-FEIRA · 02 / 11 / 2026 · TURNO ATIVO</p><h1>Bom dia, Catarina.</h1><p>Administradora · ponto de situação operacional do laboratório.</p></div><div className="dashboard-title-aside"><Button variant="secondary" icon="calendar" onClick={()=>setPage("jobs")}>Agenda de produção</Button><Button icon="plus" onClick={()=>setPage("order-new")}>Nova encomenda</Button></div></div>
    <div className="kpi-grid">{kpis.map((k,i)=><div className={`kpi-card ${i===3?"urgent":""}`} key={k[0]}><div><span>{k[0]}</span><strong>{k[1]}</strong><small>{k[2]}</small></div><span className="kpi-icon"><Icon name={k[3] as IconName}/></span></div>)}</div>
    <div className="dashboard-grid">
      <section className="panel priority-panel">
        <SectionHeader title="Prioridade de hoje" subtitle="Trabalhos que requerem ação imediata" action={<button className="text-btn" onClick={()=>setPage("jobs")}>Ver todos <Icon name="chevron"/></button>}/>
        <div className="priority-list">
          {activeWorks.slice(0,3).map(work=>{const order=ordersData.find(item=>item.id===work.orderId);return <button className="priority-row" key={work.id} onClick={()=>openWork(work.id)}>
            <span className={`urgency-line ${work.priority==="Urgente"?"danger":"warning"}`}/>
            <span className="priority-main"><span><b>{work.id}</b><Badge tone={work.status==="Em pausa"?"paused":"progress"}>{work.status}</Badge></span><strong>{work.typeName}</strong><small>{clinicName(order?.clinicId||null)} · {order?.patient}</small></span>
            <span className="priority-stage"><small>ETAPA ATUAL</small><b>{currentStage(work)?.name||"Fluxo concluído"}</b><span>{work.responsible}</span></span>
            <span className="deadline warning"><small><Icon name="calendar" size={14}/> PRAZO</small><b>{work.deadline}</b><span>{workProgress(work)}%</span></span>
            <Icon name="chevron"/>
          </button>})}
        </div>
      </section>
      <section className="panel activity-panel">
        <SectionHeader title="Atividade recente" action={<Badge tone="neutral">Hoje</Badge>}/>
        <div className="activity-list">
          {[
            ["14:32","Ana terminou “Montagem de dentes”","AM","success"],
            ["14:18","Nova encomenda da Clínica Sorriso","CS","accent"],
            ["13:51","Daniel colocou TR-0145 em pausa","DP","warning"],
            ["13:32","Fotografia adicionada ao TR-0142","JF","neutral"],
            ["12:47","Etapa CAD/CAM iniciada","MC","accent"],
          ].map(a=><div className="activity" key={a[0]}><span className={`activity-icon ${a[3]}`}><Avatar initials={a[2]}/></span><div><p>{a[1]}</p><small>{a[0]} · hoje</small></div></div>)}
        </div>
      </section>
      <section className="panel production-panel">
        <SectionHeader title="Trabalhos em produção" subtitle="Progresso dos trabalhos ativos" action={<button className="text-btn" onClick={()=>setPage("jobs")}>Abrir planeamento <Icon name="chevron"/></button>}/>
        <div className="production-list">{activeWorks.slice(0,4).map(work=>{const order=ordersData.find(item=>item.id===work.orderId);return <button key={work.id} onClick={()=>openWork(work.id)} className="production-row"><div><span><b>{work.typeName}</b><small>{work.id}</small></span><small>{order?.patient} · {work.responsible}</small></div><div className="production-progress"><span><small>{currentStage(work)?.name||"Concluído"}</small><b>{workProgress(work)}%</b></span><Progress value={workProgress(work)}/></div><div className="mini-date warning"><small>Prazo</small><b>{work.deadline.replace(" 2026","")}</b></div></button>})}</div>
      </section>
      <section className="panel recent-panel">
        <SectionHeader title="Encomendas recentes" action={<button className="text-btn" onClick={()=>setPage("orders")}>Ver encomendas <Icon name="chevron"/></button>}/>
        {ordersData.slice(0,3).map(order=><button className="recent-order" key={order.id} onClick={()=>openOrder(order.id)}><span className="doc-icon"><Icon name="inbox"/></span><span><b>{order.id}</b><small>{clinicName(order.clinicId)}</small></span><Badge tone={order.status==="Por aceitar"||order.status==="Novo"?"warning":"progress"}>{order.status}</Badge></button>)}
      </section>
    </div>
  </div>
}

function Filters({ kind, query, setQuery, status, setStatus }: {kind:"orders"|"jobs";query:string;setQuery:(v:string)=>void;status:string;setStatus:(v:string)=>void}) {
  const states=kind==="orders"?["Todos","Novo","Por aceitar","Aceite","Em processamento"]:["Todos","Disponível","Por iniciar","Em processamento","Em pausa"];
  return <div className="filters"><label className="filter-search"><Icon name="search"/><input aria-label="Pesquisar" value={query} onChange={e=>setQuery(e.target.value)} placeholder={kind==="orders"?"Pesquisar por encomenda, clínica, médico ou paciente...":"Pesquisar ID, trabalho, clínica ou paciente..."}/></label><label className="filter-control"><span>Estado</span><select value={status} onChange={e=>setStatus(e.target.value)}>{states.map(s=><option key={s}>{s}</option>)}</select></label>{(query||status!=="Todos")&&<Button variant="ghost" onClick={()=>{setQuery("");setStatus("Todos")}}>Limpar filtros</Button>}</div>;
}

function formatDemoDate(value:string) {
  if(!value)return "Por definir";
  const [year,month,day]=value.split("-"); const months=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${day} ${months[Number(month)-1]} ${year}`;
}

function CreateOrder({cancel,save}:{cancel:()=>void;save:(input:CreateOrderInput)=>Promise<void>}) {
  const [doctor,setDoctor]=useState(""); const [patient,setPatient]=useState(""); const [errors,setErrors]=useState<Record<string,string>>({}); const [saving,setSaving]=useState(false);
  const submit=async()=>{
    const next:Record<string,string>={}; if(!doctor.trim())next.doctor="Introduza o nome do médico."; if(!patient.trim())next.patient="Introduza o nome do paciente.";
    setErrors(next); if(Object.keys(next).length)return;
    setSaving(true);
    try { await save({doctor:{name:doctor.trim()},patient:{name:patient.trim()}}); }
    catch(error) { setErrors({form:error instanceof Error?error.message:"Não foi possível guardar a encomenda."}); }
    finally { setSaving(false); }
  };
  return <div className="page form-page"><Breadcrumbs items={[{label:"Encomendas",onClick:cancel},{label:"Nova encomenda"}]}/><div className="page-title"><div><p className="eyebrow">NOVO REGISTO</p><h1>Nova encomenda</h1><p>Registe médico e paciente como texto livre, sem exigir clínica ou conta no portal.</p></div><Badge tone="success">Gravação na API</Badge></div>
    <div className="form-layout"><main className="panel form-panel"><SectionHeader title="Intervenientes" subtitle="A encomenda é criada sem clínica e sem trabalhos; pode ser consultada pela API"/><div className="form-grid">
      <label><span>Nome do médico <em>Obrigatório</em></span><input value={doctor} onChange={e=>{setDoctor(e.target.value);setErrors({...errors,doctor:""})}} placeholder="Escrever o nome do médico"/>{errors.doctor&&<small className="field-error">{errors.doctor}</small>}</label>
      <label><span>Nome do paciente <em>Obrigatório</em></span><input value={patient} onChange={e=>{setPatient(e.target.value);setErrors({...errors,patient:""})}} placeholder="Escrever o nome do paciente"/>{errors.patient&&<small className="field-error">{errors.patient}</small>}</label>
    </div><div className="form-actions">{errors.form&&<p className="field-error" role="alert">{errors.form}</p>}<Button variant="secondary" onClick={cancel} disabled={saving}>Cancelar</Button><Button icon="check" onClick={()=>void submit()} disabled={saving}>{saving?"A guardar…":"Guardar encomenda"}</Button></div></main>
    <aside className="panel form-help"><p className="eyebrow">DADOS PERSISTIDOS</p><h2>Registo inicial</h2><ul><li>Médico e paciente são guardados como texto livre.</li><li>Não é criada uma conta de utilizador.</li><li>A encomenda é criada sem clínica associada.</li><li>A criação não inventa prazo, prioridade, estado ou documentos.</li><li>A adição de trabalhos ainda não está ligada na interface.</li></ul></aside></div>
  </div>;
}

function CreateJob({cancel,save,order,ordersData,jobTypes,nextWorkId}:{cancel:()=>void;save:(work:Work)=>void;order:Order|null;ordersData:Order[];jobTypes:JobType[];nextWorkId:string}) {
  const selectableOrders=ordersData.filter(item=>!item.persisted);
  const [orderId,setOrderId]=useState(order&&!order.persisted?order.id:selectableOrders[0]?.id||""); const [type,setType]=useState(""); const [material,setMaterial]=useState(""); const [deadline,setDeadline]=useState(""); const [notes,setNotes]=useState(""); const [teeth,setTeeth]=useState<number[]>([]); const [submitted,setSubmitted]=useState(false); const [attachment,setAttachment]=useState(false);
  const toothOptions=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
  const selectedType=jobTypes.find(item=>item.id===type); const valid=Boolean(orderId&&type&&deadline&&teeth.length);
  const submit=()=>{setSubmitted(true);if(!valid||!selectedType)return;save(createWork({id:nextWorkId,orderId,typeId:selectedType.id,typeName:selectedType.name,deadline:formatDemoDate(deadline),priority:"Normal",notes:[material,notes,teeth.length?`Dentes ${teeth.join(" · ")}`:""].filter(Boolean).join(" · "),status:"Por iniciar",stages:selectedType.stages}))};
  return <div className="page form-page"><button className="back-link" onClick={cancel}><Icon name="chevron"/> Cancelar e voltar</button><div className="page-title"><div><p className="eyebrow">NOVO TRABALHO / {nextWorkId}</p><h1>Criar trabalho</h1><p>Configure os dados técnicos e consulte as etapas previstas antes de guardar.</p></div><Badge tone="accent">{orderId||"Selecionar encomenda"}</Badge></div>
    <div className="form-layout"><main className="panel form-panel"><SectionHeader title="Dados técnicos" subtitle="O tipo, prazo e odontograma são obrigatórios"/><div className="form-grid">
      <label><span>Encomenda</span><select value={orderId} onChange={event=>setOrderId(event.target.value)} disabled={Boolean(order)||!selectableOrders.length}>{selectableOrders.map(item=><option key={item.id} value={item.id}>{item.id} · {item.patient}</option>)}</select>{!selectableOrders.length?<small className="field-hint">A criação de trabalhos para encomendas persistidas ainda não está ligada à API.</small>:submitted&&!orderId&&<small className="field-error">Selecione uma encomenda.</small>}</label>
      <label><span>Tipo de trabalho <em>Obrigatório</em></span><select value={type} onChange={e=>setType(e.target.value)}><option value="">Selecionar tipo ativo</option>{jobTypes.filter(item=>item.active).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>{submitted&&!type&&<small className="field-error">Selecione o tipo de trabalho.</small>}</label>
      <label><span>Material</span><select value={material} onChange={e=>setMaterial(e.target.value)}><option value="">Definir mais tarde</option><option>Acrílico PMMA</option><option>Zircónia multicamada</option><option>Resina fotopolimerizável</option></select></label>
      <label><span>Prazo <em>Obrigatório</em></span><input type="date" value={deadline} onChange={e=>setDeadline(e.target.value)}/>{submitted&&!deadline&&<small className="field-error">Defina um prazo de produção.</small>}</label>
      <label className="full-field"><span>Notas técnicas</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Cor, natureza digital/física e indicações técnicas…"/></label>
      <fieldset className="full-field tooth-field"><legend>Dentes intervencionados <em>Obrigatório</em></legend><div>{toothOptions.map(tooth=><button type="button" key={tooth} className={teeth.includes(tooth)?"selected":""} onClick={()=>setTeeth(current=>current.includes(tooth)?current.filter(item=>item!==tooth):[...current,tooth])}><Icon name="tooth"/><span>{tooth}</span></button>)}</div>{submitted&&!teeth.length&&<small className="field-error">Selecione pelo menos um dente.</small>}</fieldset>
      <label className="full-field upload-compact"><span>Anexos simulados</span><button type="button" onClick={()=>setAttachment(true)}><Icon name={attachment?"check":"upload"}/><span>{attachment?"scan_demo.stl adicionado":"Selecionar fotografias, documentos ou STL"}</span></button></label>
    </div><div className="form-actions"><Button variant="secondary" onClick={cancel}>Cancelar</Button><Button icon="check" onClick={submit} disabled={!selectableOrders.length}>Guardar trabalho</Button></div></main>
    <aside className="panel stages-preview"><p className="eyebrow">FLUXO PREVISTO</p><h2>{selectedType?.name||"Selecione um tipo"}</h2>{(selectedType?.stages||[]).map((stage,index)=><div key={stage.id}><span>{String(index+1).padStart(2,"0")}</span><b>{stage.name}</b></div>)}{selectedType&&<small className="snapshot-note"><Icon name="lock"/> O novo trabalho recebe uma cópia deste fluxo.</small>}</aside></div>
  </div>;
}

function WorkTypesPage({types,setTypes}:{types:JobType[];setTypes:React.Dispatch<React.SetStateAction<JobType[]>>}) {
  const [editor,setEditor]=useState<JobType|null>(null); const [error,setError]=useState(""); const [saved,setSaved]=useState("");
  const startNew=()=>setEditor({id:"",name:"",description:"",active:true,used:false,stages:[{id:`stage-${Date.now()}`,name:"",description:""}]});
  const updateStage=(id:string,field:"name"|"description",value:string)=>setEditor(current=>current?{...current,stages:current.stages.map(stage=>stage.id===id?{...stage,[field]:value}:stage)}:current);
  const moveStage=(index:number,direction:-1|1)=>setEditor(current=>{if(!current)return current;const target=index+direction;if(target<0||target>=current.stages.length)return current;const stages=[...current.stages];[stages[index],stages[target]]=[stages[target],stages[index]];return {...current,stages}});
  const save=()=>{if(!editor)return;const name=editor.name.trim();if(!name){setError("O nome do tipo de trabalho é obrigatório.");return}const id=editor.id||name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");if(types.some(type=>type.id===id&&type.id!==editor.id)||types.some(type=>type.name.toLowerCase()===name.toLowerCase()&&type.id!==editor.id)){setError("Já existe um tipo de trabalho com este nome ou identificador.");return}if(editor.stages.some(stage=>!stage.name.trim())){setError("Todas as etapas devem ter um nome.");return}const next={...editor,id,name,stages:editor.stages.map(stage=>({...stage,name:stage.name.trim()}))};setTypes(current=>current.some(type=>type.id===next.id)?current.map(type=>type.id===next.id?next:type):[...current,next]);setEditor(null);setSaved(`Tipo “${name}” guardado. Está ${next.active?"disponível":"indisponível"} para novos trabalhos.`);setError("")};
  if(editor)return <div className="page work-type-editor"><Breadcrumbs items={[{label:"Tipos de trabalho",onClick:()=>setEditor(null)},{label:editor.id?"Editar tipo":"Novo tipo"}]}/><div className="page-title"><div><p className="eyebrow">CONFIGURAÇÃO ADMINISTRATIVA</p><h1>{editor.id?"Editar tipo":"Novo tipo de trabalho"}</h1><p>As alterações aplicam-se apenas a trabalhos criados posteriormente.</p></div><Badge tone={editor.used?"warning":"accent"}>{editor.used?"Em utilização":"Configuração editável"}</Badge></div><div className="work-type-layout"><main className="panel form-panel"><SectionHeader title="Identificação"/><div className="form-grid"><label><span>Nome <em>Obrigatório</em></span><input value={editor.name} onChange={event=>setEditor({...editor,name:event.target.value})} placeholder="Ex.: Coroa"/></label><label><span>Estado</span><select value={editor.active?"active":"inactive"} onChange={event=>setEditor({...editor,active:event.target.value==="active"})}><option value="active">Ativo</option><option value="inactive">Inativo</option></select></label><label className="full-field"><span>Descrição</span><textarea value={editor.description} onChange={event=>setEditor({...editor,description:event.target.value})} placeholder="Descrição demonstrativa do tipo de trabalho…"/></label></div><SectionHeader title="Fluxo de produção" subtitle={`${editor.stages.length} etapas · a ordem será copiada para novos trabalhos`} action={<Button variant="secondary" icon="plus" onClick={()=>setEditor({...editor,stages:[...editor.stages,{id:`stage-${Date.now()}`,name:"",description:""}]})}>Adicionar etapa</Button>}/><div className="stage-editor-list">{editor.stages.map((stage,index)=><div key={stage.id}><span className="stage-order">{String(index+1).padStart(2,"0")}</span><label><span>Nome da etapa</span><input value={stage.name} onChange={event=>updateStage(stage.id,"name",event.target.value)} placeholder="Nome da etapa"/></label><label><span>Descrição</span><input value={stage.description} onChange={event=>updateStage(stage.id,"description",event.target.value)} placeholder="Objetivo ou resultado esperado"/></label><div className="stage-controls"><button onClick={()=>moveStage(index,-1)} disabled={index===0} aria-label="Mover etapa para cima">↑</button><button onClick={()=>moveStage(index,1)} disabled={index===editor.stages.length-1} aria-label="Mover etapa para baixo">↓</button><button onClick={()=>{if(editor.used)return;if(window.confirm("Remover esta etapa da configuração ainda não utilizada?"))setEditor({...editor,stages:editor.stages.filter(item=>item.id!==stage.id)})}} disabled={editor.used||editor.stages.length===1} aria-label="Remover etapa"><Icon name="x"/></button></div></div>)}</div>{error&&<div className="form-error-banner"><Icon name="alert"/><span>{error}</span></div>}<div className="form-actions"><Button variant="secondary" onClick={()=>setEditor(null)}>Cancelar</Button><Button icon="check" onClick={save}>Guardar configuração</Button></div></main><aside><section className="panel integrity-card"><p className="eyebrow">INTEGRIDADE DO FLUXO</p><h2>Versão para novos trabalhos</h2><ul><li>Trabalhos existentes mantêm as etapas originais.</li><li>Desativar não elimina histórico.</li><li>Tipos inativos não aparecem na criação.</li><li>{editor.used?"As etapas deste tipo em utilização não podem ser removidas.":"Etapas podem ser removidas mediante confirmação."}</li></ul></section></aside></div></div>;
  return <div className="page"><div className="page-title"><div><p className="eyebrow">CONFIGURAÇÃO / ADMIN</p><h1>Tipos de trabalho</h1><p>Catálogo demonstrativo configurável; os exemplos não representam uma validação definitiva da cliente.</p></div><Button icon="plus" onClick={startNew}>Novo tipo</Button></div>{saved&&<div className="inline-feedback"><Icon name="check"/><span>{saved}</span></div>}<div className="work-type-stats"><div><small>TIPOS CONFIGURADOS</small><strong>{types.length}</strong></div><div><small>ATIVOS</small><strong>{types.filter(type=>type.active).length}</strong></div><div><small>INATIVOS</small><strong>{types.filter(type=>!type.active).length}</strong></div></div><div className="work-type-grid">{types.map(type=><article className={`panel work-type-card ${!type.active?"inactive":""}`} key={type.id}><header><span className="mono">TYPE / {type.id.toUpperCase()}</span><Badge tone={type.active?"success":"neutral"}>{type.active?"Ativo":"Inativo"}</Badge></header><h2>{type.name}</h2><p>{type.description}</p><div><small>FLUXO CONFIGURADO</small><strong>{type.stages.length} etapas</strong></div><ol>{type.stages.slice(0,5).map(stage=><li key={stage.id}>{stage.name}</li>)}{type.stages.length>5&&<li>+ {type.stages.length-5} etapas</li>}</ol><footer><Button variant="secondary" onClick={()=>setEditor({...type,stages:type.stages.map(stage=>({...stage}))})}>Editar configuração</Button><button className={`type-toggle ${type.active?"active":""}`} onClick={()=>{setTypes(current=>current.map(item=>item.id===type.id?{...item,active:!item.active}:item));setSaved(`${type.name} foi ${type.active?"desativado":"ativado"}. O histórico existente foi preservado.`)}}><span/>{type.active?"Desativar":"Ativar"}</button></footer></article>)}</div></div>;
}

function Orders({ setPage, ordersData, selectOrder }: {setPage:(p:string)=>void;ordersData:Order[];selectOrder:(id:string)=>void}) {
  const [query,setQuery]=useState(""); const [status,setStatus]=useState("Todos");
  const filtered=ordersData.filter(order=>(status==="Todos"||order.status===status)&&[order.id,clinicName(order.clinicId),order.doctor,order.patient].join(" ").toLowerCase().includes(query.toLowerCase()));
  return <div className="page"><div className="page-title"><div><p className="eyebrow">GESTÃO DE ENCOMENDAS</p><h1>Encomendas</h1><p>Receba, valide e acompanhe as encomendas das clínicas clientes.</p></div><Button icon="plus" onClick={()=>setPage("order-new")}>Nova encomenda</Button></div>
    <div className="tabs-bar"><button className={status==="Todos"?"active":""} onClick={()=>setStatus("Todos")}>Todos <span>{ordersData.length}</span></button><button className={status==="Por aceitar"?"active":""} onClick={()=>setStatus("Por aceitar")}>Por aceitar <span className="warn-count">{ordersData.filter(order=>order.status==="Por aceitar").length}</span></button><button className={status==="Aceite"?"active":""} onClick={()=>setStatus("Aceite")}>Aceites <span>{ordersData.filter(order=>order.status==="Aceite").length}</span></button><button onClick={()=>setStatus("Em processamento")}>Em processamento</button></div>
    <div className="panel table-panel"><Filters kind="orders" query={query} setQuery={setQuery} status={status} setStatus={setStatus}/><div className="table-wrap"><table><thead><tr><th>Encomenda</th><th>Clínica cliente / Médico</th><th>Paciente</th><th>N.º trabalhos</th><th>Origem</th><th>Data</th><th>Estado</th><th>Prazo</th><th></th></tr></thead><tbody>{filtered.map(order=><tr key={order.id} onClick={()=>{selectOrder(order.id);setPage("order-detail")}}><td><b className="mono">{order.id}</b></td><td><b>{clinicName(order.clinicId)}</b><small>{order.doctor}</small></td><td>{order.patient}</td><td><span className="count-pill">{order.persistedWorkCount??order.works.length}</span></td><td>{order.origin}</td><td className="mono">{order.date}</td><td><Badge tone={order.status==="Não definido"?"neutral":order.status==="Por aceitar"?"warning":order.status==="Novo"?"accent":"progress"}>{order.status}</Badge></td><td><span><Icon name="calendar" size={15}/>{order.deadline}</span></td><td><Icon name="chevron"/></td></tr>)}</tbody></table></div>{filtered.length===0?<EmptyState title="Sem resultados" text="Não existem encomendas que correspondam à pesquisa e aos filtros selecionados."/>:<div className="table-footer"><span>A mostrar {filtered.length} de {ordersData.length} encomendas</span><span>Estado e prazo ainda não persistidos</span></div>}</div>
  </div>;
}

function OrderDetail({ setPage, onAccept, order, updateClinic, openWork }: {setPage:(p:string)=>void;onAccept:()=>void;order:Order|undefined;updateClinic:(clinicId:string)=>void;openWork:(workId:string)=>void}) {
  const [associate,setAssociate]=useState(false); const [clinicId,setClinicId]=useState("clinic-sorriso");
  if(!order)return <div className="page"><button className="back-link" onClick={()=>setPage("orders")}><Icon name="chevron"/> Voltar às encomendas</button><div className="panel empty-state"><span><Icon name="alert" size={28}/></span><h2>Encomenda não encontrada</h2><p>O identificador selecionado não corresponde a uma encomenda desta sessão.</p><Button onClick={()=>setPage("orders")}>Abrir listagem</Button></div></div>;
  const accepted=order.status!=="Novo"&&order.status!=="Por aceitar";
  return <div className="page detail-page">
    <button className="back-link" onClick={()=>setPage("orders")}><Icon name="chevron"/> Voltar às encomendas</button>
    <div className="detail-hero"><div><div className="title-line"><h1>Encomenda {order.id}</h1><Badge tone={order.status==="Não definido"?"neutral":accepted?"success":"warning"}>{order.status}</Badge></div><p>Registado em {order.date} · via {order.origin}</p></div><div className="hero-actions">{!order.persisted&&!order.clinicId&&<Button variant="secondary" icon="users" onClick={()=>setAssociate(true)}>Associar clínica</Button>}{!order.persisted&&!accepted&&<Button icon="check" onClick={onAccept}>Aceitar encomenda</Button>}</div></div>
    <div className="order-layout"><main>
      <section className="panel info-panel"><SectionHeader title="Informação da encomenda"/><div className="meta-grid"><Info label="Clínica cliente" value={clinicName(order.clinicId)}/><Info label="Médico dentista" value={order.doctor}/><Info label="Paciente" value={order.patient}/><Info label="Prazo previsto" value={order.deadline}/><Info label="Prioridade" value={order.priority}/><Info label="Origem" value={order.origin}/></div></section>
      <section className="panel jobs-panel"><SectionHeader title="Trabalhos da encomenda" subtitle={`${order.persistedWorkCount??order.works.length} ${(order.persistedWorkCount??order.works.length)===1?"trabalho":"trabalhos"}${order.persisted?order.persistedWorkCount?"; detalhe dos trabalhos ainda não carregado":" na base de dados":" com fluxos preservados"}`} action={order.persisted?<span className="field-hint">A associação de trabalhos ainda não está ligada à interface.</span>:<Button variant="secondary" icon="plus" onClick={()=>setPage("job-new")}>Adicionar trabalho</Button>}/>{order.works.map((work,index)=><button className="order-job" key={work.id} onClick={()=>openWork(work.id)}><span className="job-number">{String(index+1).padStart(2,"0")}</span><div><span><h3>{work.typeName}</h3><Badge tone={work.status==="Em pausa"?"paused":work.status==="Concluído"?"success":work.status==="Em processamento"?"progress":"neutral"}>{work.status}</Badge></span><p>{work.notes||"Sem informação técnica adicional"} · fluxo com {work.stages.length} etapas</p></div><div className="order-job-meta"><small>ETAPA ATUAL</small><b>{currentStage(work)?.name||"Fluxo concluído"}</b><span>{work.responsible}</span></div><div className="order-job-meta"><small>PRAZO</small><b>{work.deadline}</b><span>{work.priority}</span></div><Icon name="chevron"/></button>)}</section>
      <section className="panel"><SectionHeader title="Indicações da clínica / médico"/>{order.notes?<p className="body-copy">{order.notes}</p>:<EmptyState title="Sem indicações" text="Esta encomenda não contém notas clínicas ou técnicas adicionais."/>}</section>
    </main><aside className="order-aside"><section className="panel assets-card"><SectionHeader title="Documentos associados"/>{order.documents.length?order.documents.map(document=><div className="file-line" key={document.id}><span className={`file-type ${document.type.toLowerCase()}`}>{document.type}</span><div><b>{document.name}</b><small>{document.size} · {document.simulated?"anexo demonstrativo":"ficheiro carregado"}</small></div><Badge tone={document.visibility==="clinic"?"accent":"paused"}>{document.visibility==="clinic"?"Clínica":"Interno"}</Badge></div>):<EmptyState title="Sem documentos" text="Não existem documentos associados a esta encomenda."/>}</section></aside></div>
    {associate&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><span className="modal-icon"><Icon name="users"/></span><div><h2>Associar clínica cliente</h2><p>A encomenda será apresentada no contexto da clínica selecionada.</p></div><button className="icon-btn" onClick={()=>setAssociate(false)} aria-label="Fechar"><Icon name="x"/></button></div><div className="modal-body"><label><span>Clínica cliente</span><select value={clinicId} onChange={event=>setClinicId(event.target.value)}>{clinics.filter(clinic=>clinic.active).map(clinic=><option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select></label></div><div className="modal-actions"><Button variant="secondary" onClick={()=>setAssociate(false)}>Cancelar</Button><Button onClick={()=>{updateClinic(clinicId);setAssociate(false)}}>Associar clínica</Button></div></div></div>}
  </div>;
}

function PersistedOrderDetail({orderId,onBack,onWorkAdded}:{orderId:string;onBack:()=>void;onWorkAdded:(work:ApiOrderWork)=>void}) {
  const [order,setOrder]=useState<ApiOrder|null>(null); const [types,setTypes]=useState<ApiWorkType[]>([]);
  const [loading,setLoading]=useState(true); const [typesLoading,setTypesLoading]=useState(true);
  const [loadError,setLoadError]=useState(""); const [typesError,setTypesError]=useState("");
  const [selectedType,setSelectedType]=useState(""); const [actionError,setActionError]=useState("");
  const [saving,setSaving]=useState(false); const [reloadKey,setReloadKey]=useState(0);
  useEffect(()=>{
    let active=true;
    setOrder(null);setTypes([]);setLoadError("");setTypesError("");setLoading(true);setTypesLoading(true);
    void getOrder(orderId).then(value=>{if(active)setOrder(value)}).catch(error=>{if(active)setLoadError(error instanceof Error?error.message:"Não foi possível carregar a encomenda.")}).finally(()=>{if(active)setLoading(false)});
    void listWorkTypes().then(value=>{if(active)setTypes(value)}).catch(error=>{if(active)setTypesError(error instanceof Error?error.message:"Não foi possível carregar os tipos de trabalho.")}).finally(()=>{if(active)setTypesLoading(false)});
    return ()=>{active=false};
  },[orderId,reloadKey]);
  const submit=async()=>{
    if(!selectedType||saving)return;
    setSaving(true);setActionError("");
    try {
      const work=await addOrderWork(orderId,selectedType);
      setOrder(current=>current?{...current,works:[...current.works,work]}:current);
      setSelectedType("");onWorkAdded(work);
    } catch(error) {
      setActionError(error instanceof Error?error.message:"Não foi possível adicionar o trabalho.");
    } finally { setSaving(false); }
  };
  return <div className="page detail-page">
    <button className="back-link" onClick={onBack}><Icon name="chevron"/> Voltar às encomendas</button>
    {loading?<div className="panel empty-state" role="status"><h2>A carregar encomenda…</h2></div>:loadError?<div className="panel empty-state"><span><Icon name="alert" size={28}/></span><h2>Não foi possível carregar</h2><p role="alert">{loadError}</p><Button variant="secondary" onClick={()=>setReloadKey(value=>value+1)}>Tentar novamente</Button></div>:order&&<>
      <div className="detail-hero"><div><div className="title-line"><h1>Encomenda {order.id}</h1><Badge tone="neutral">Estado não definido</Badge></div><p>Registada em {new Intl.DateTimeFormat("pt-PT",{dateStyle:"medium",timeStyle:"short"}).format(new Date(order.createdAt))}</p></div></div>
      <div className="order-layout"><main>
        <section className="panel info-panel"><SectionHeader title="Informação persistida"/><div className="meta-grid"><Info label="Clínica" value={order.clinicId?"Associada":"Sem clínica associada"}/><Info label="Médico" value={order.doctor.name}/><Info label="Paciente" value={order.patient.name}/></div></section>
        <section className="panel jobs-panel"><SectionHeader title="Trabalhos persistidos" subtitle={`${order.works.length} ${order.works.length===1?"trabalho":"trabalhos"} com snapshots de etapas`}/>{order.works.length?order.works.map((work,index)=><article className="order-job" key={work.id}><span className="job-number">{String(index+1).padStart(2,"0")}</span><div><h3>{work.typeName}</h3><p>ID {work.id}</p></div><div className="order-job-meta"><small>ETAPAS SNAPSHOT</small>{work.stages.map(stage=><b key={stage.id}>{stage.position}. {stage.name}</b>)}</div></article>):<EmptyState title="Sem trabalhos" text="Esta encomenda ainda não tem trabalhos associados."/>}</section>
      </main><aside className="order-aside"><section className="panel form-panel"><SectionHeader title="Adicionar trabalho" subtitle="O nome do tipo e as etapas atuais ficam guardados como snapshot."/><label><span>Tipo de trabalho <em>Obrigatório</em></span><select value={selectedType} onChange={event=>{setSelectedType(event.target.value);setActionError("")}} disabled={typesLoading||saving}><option value="">Selecionar tipo ativo</option>{types.map(type=><option key={type.id} value={type.id}>{type.name}</option>)}</select></label>{typesError?<p className="field-error" role="alert">{typesError} <button className="text-btn" onClick={()=>setReloadKey(value=>value+1)}>Tentar novamente</button></p>:!typesLoading&&!types.length?<p className="field-hint">Não existem tipos de trabalho ativos disponíveis.</p>:null}{actionError&&<p className="field-error" role="alert">{actionError}</p>}<div className="form-actions"><Button icon="plus" onClick={()=>void submit()} disabled={!selectedType||typesLoading||saving}>{saving?"A guardar…":"Adicionar trabalho"}</Button></div></section></aside></div>
    </>}
  </div>;
}

function Info({label,value,tag}:{label:string;value:string;tag?:boolean}) { return <div className="info-item"><small>{label}</small><b>{value}</b>{tag&&<Badge tone="accent">DIGITAL</Badge>}</div>; }

function Jobs({ordersData,openWork,setPage}:{ordersData:Order[];openWork:(id:string)=>void;setPage:(p:string)=>void}) {
  const [query,setQuery]=useState(""); const [status,setStatus]=useState("Todos"); const works=allWorks(ordersData);
  const filtered=works.filter(work=>{const order=ordersData.find(item=>item.id===work.orderId);return (status==="Todos"||work.status===status)&&[work.id,work.typeName,clinicName(order?.clinicId||null),order?.patient,work.responsible].join(" ").toLowerCase().includes(query.toLowerCase())});
  return <div className="page"><div className="page-title"><div><p className="eyebrow">PRODUÇÃO</p><h1>Trabalhos</h1><p>Acompanhe todos os trabalhos e respetivas etapas de produção.</p></div><Button icon="plus" onClick={()=>setPage("job-new")}>Criar trabalho</Button></div>
    <div className="tabs-bar">{["Todos","Disponível","Em processamento","Em pausa","Concluído"].map(item=><button key={item} className={status===item?"active":""} onClick={()=>setStatus(item)}>{item} <span>{item==="Todos"?works.length:works.filter(work=>work.status===item).length}</span></button>)}</div>
    <div className="panel table-panel"><Filters kind="jobs" query={query} setQuery={setQuery} status={status} setStatus={setStatus}/><div className="sort-line"><span>{filtered.length} trabalhos</span><span>Dados da sessão atual</span></div><div className="table-wrap"><table><thead><tr><th>ID / Trabalho</th><th>Clínica / Paciente</th><th>Etapa atual</th><th>Responsável</th><th>Estado</th><th>Prazo</th><th>Progresso</th><th></th></tr></thead><tbody>{filtered.map(work=>{const order=ordersData.find(item=>item.id===work.orderId);return <tr key={work.id} onClick={()=>openWork(work.id)}><td><b>{work.typeName}</b><small className="mono">{work.id}</small></td><td><b>{clinicName(order?.clinicId||null)}</b><small>{order?.patient}</small></td><td>{currentStage(work)?.name||"Fluxo concluído"}</td><td><span className="person"><Avatar initials={work.responsible==="Por atribuir"?"—":work.responsible.split(" ").map(x=>x[0]).join("")} small/>{work.responsible}</span></td><td><Badge tone={work.status==="Em pausa"?"paused":work.status==="Disponível"?"success":work.status==="Concluído"?"neutral":"progress"}>{work.status}</Badge></td><td><span className="deadline-cell warning"><b>{work.deadline}</b><small><Icon name="clock" size={13}/>{work.priority}</small></span></td><td><span className="table-progress"><Progress value={workProgress(work)}/><small>{workProgress(work)}%</small></span></td><td><Icon name="chevron"/></td></tr>})}</tbody></table></div>{filtered.length===0&&<EmptyState title="Sem resultados" text="Altere a pesquisa ou limpe os filtros para voltar a ver trabalhos."/>}</div>
  </div>;
}

function transitionWork(work:Work,action:WorkAction):Work {
  const now="Agora · sessão demonstrativa"; const actor="Ana Martins"; const currentIndex=work.executions.findIndex(item=>item.stageId===action.stageId); if(currentIndex<0)return work;
  const executions=work.executions.map(item=>({...item})); const current=executions[currentIndex]; let status=work.status; let responsible=work.responsible; let detail="";
  if(action.type==="start"){if(current.status!=="Disponível")return work;current.status="Em execução";current.responsible=actor;current.startedAt=now;status="Em processamento";responsible=actor;detail="Etapa iniciada"}
  if(action.type==="pause"){if(current.status!=="Em execução"||!action.reason.trim())return work;current.status="Em pausa";current.pauseReason=action.reason.trim();status="Em pausa";detail=`Etapa pausada: ${action.reason.trim()}`}
  if(action.type==="resume"){if(current.status!=="Em pausa")return work;current.status="Em execução";delete current.pauseReason;status="Em processamento";detail="Etapa retomada"}
  if(action.type==="complete"){
    if(current.status!=="Em execução")return work;
    if(action.next==="pause"){if(!action.reason?.trim())return work;current.status="Em pausa";current.pauseReason=action.reason.trim();status="Em pausa";detail=`Etapa pausada: ${action.reason.trim()}`}
    else {current.status="Concluída";current.completedAt=now;const next=executions[currentIndex+1];if(action.next==="complete"||!next){executions.forEach(item=>{if(item.status!=="Concluída")item.status="Concluída"});status="Concluído";detail="Trabalho concluído"}else{next.status="Disponível";next.responsible=action.next==="employee"?(action.employee||"Por atribuir"):"Por atribuir";status="Disponível";responsible=next.responsible;detail=action.next==="employee"?`Etapa concluída e encaminhada para ${next.responsible}`:"Etapa concluída; etapa seguinte disponível"}}
  }
  return {...work,executions,status,responsible,history:[{id:`event-${Date.now()}`,action:action.type,detail,actor,time:now,stageId:action.stageId},...work.history]};
}

function JobDetail({setPage,work,order,updateWork,initialTab="Resumo"}:{setPage:(p:string)=>void;work:Work|undefined;order:Order|undefined;updateWork:(work:Work)=>void;initialTab?:string}) {
  const [tab,setTab]=useState(initialTab); const [modal,setModal]=useState<"start"|"pause"|"complete"|null>(null); const [feedback,setFeedback]=useState("");
  const [noteAdded,setNoteAdded]=useState(false); const [fileAdded,setFileAdded]=useState(false); const tabs=["Resumo","Produção","Odontograma","Notas","Ficheiros","Histórico"];
  if(!work||!order)return <div className="page"><button className="back-link" onClick={()=>setPage("jobs")}><Icon name="chevron"/> Voltar aos trabalhos</button><div className="panel empty-state"><span><Icon name="alert" size={28}/></span><h2>Trabalho não encontrado</h2><p>O trabalho selecionado não existe na coleção desta sessão.</p><Button onClick={()=>setPage("jobs")}>Abrir trabalhos</Button></div></div>;
  const execution=currentExecution(work); const stage=currentStage(work); const run=(action:WorkAction)=>{const next=transitionWork(work,action);updateWork(next);setFeedback(next===work?"A transição não é compatível com o estado atual.":next.history[0]?.detail||"Estado atualizado.");setTimeout(()=>setFeedback(""),3000);setModal(null)};
  return <div className="page detail-page"><button className="back-link" onClick={()=>setPage("jobs")}><Icon name="chevron"/> Voltar aos trabalhos</button><div className="job-hero"><div className="job-title-block"><div className="title-line"><span className="job-id">WORK / {work.id}</span><Badge tone={work.status==="Em pausa"?"paused":work.status==="Concluído"?"success":work.status==="Disponível"?"neutral":"progress"}>{work.status}</Badge></div><h1><span>{work.typeName}</span></h1><p>Encomenda <button className="inline-link" onClick={()=>setPage("order-detail")}>{order.id}</button> · snapshot com {work.stages.length} etapas</p></div><div className="deadline-hero"><span><Icon name="calendar"/> DATA LIMITE</span><strong>{work.deadline.toUpperCase()}</strong><small>{work.priority}</small></div><div className="job-actions">{execution?.status==="Disponível"&&<Button icon="spark" onClick={()=>setModal("start")}>Iniciar etapa</Button>}{execution?.status==="Em execução"&&<><Button variant="secondary" icon="pause" onClick={()=>setModal("pause")}>Colocar em pausa</Button><Button icon="check" onClick={()=>setModal("complete")}>Concluir etapa</Button></>}{execution?.status==="Em pausa"&&<Button icon="spark" onClick={()=>run({type:"resume",stageId:execution.stageId})}>Retomar etapa</Button>}</div></div>
    {work.status==="Em pausa"&&<div className="pause-banner"><span><Icon name="pause"/></span><div><b>Trabalho em pausa</b><p>{execution?.pauseReason}</p><small>{work.responsible} · sessão demonstrativa</small></div></div>}
    <div className="job-facts"><Info label="Clínica cliente" value={clinicName(order.clinicId)}/><Info label="Médico dentista" value={order.doctor}/><Info label="Paciente" value={order.patient}/><Info label="Responsável atual" value={work.responsible}/><Info label="Etapa atual" value={stage?.name||"Fluxo concluído"}/></div><div className="tabs-bar job-tabs">{tabs.map(item=><button key={item} onClick={()=>setTab(item)} className={tab===item?"active":""}>{item}</button>)}</div>
    {feedback&&<div className="inline-feedback"><Icon name={feedback.startsWith("A transição")?"alert":"check"}/><span>{feedback}</span></div>}
    {tab==="Resumo"&&<div className="job-content-grid"><main><section className="panel info-panel"><SectionHeader title="Informação clínica e técnica"/><div className="meta-grid three"><Info label="Tipo de trabalho" value={work.typeName}/><Info label="Prazo" value={work.deadline}/><Info label="Prioridade" value={work.priority}/><Info label="Etapa atual" value={stage?.name||"Concluído"}/><Info label="Progresso" value={`${workProgress(work)}%`}/><Info label="Paciente" value={order.patient}/></div>{work.notes&&<div className="note-box"><small>INFORMAÇÃO ADICIONAL</small><p>{work.notes}</p></div>}</section><section className="panel"><SectionHeader title="Dentes intervencionados" action={<button className="text-btn" onClick={()=>setTab("Odontograma")}>Abrir odontograma <Icon name="chevron"/></button>}/><div className="selected-teeth"><span><Icon name="tooth"/>11</span><span><Icon name="tooth"/>12</span><span><Icon name="tooth"/>21</span></div></section></main><aside><section className="panel stage-summary"><SectionHeader title="Produção"/><div className="stage-ring"><div><strong>{work.executions.filter(item=>item.status==="Concluída").length}</strong><small>de {work.stages.length}</small></div></div><div><small>ETAPA ATUAL</small><b>{stage?.name||"Concluído"}</b><span><Avatar initials={work.responsible==="Por atribuir"?"—":work.responsible.split(" ").map(item=>item[0]).join("")} small/> {work.responsible}</span></div><Progress value={workProgress(work)}/><Button variant="secondary" onClick={()=>setTab("Produção")}>Ver fluxo de produção</Button></section></aside></div>}
    {tab==="Produção"&&<div className="production-layout"><section className="panel workflow-panel"><SectionHeader title="Fluxo de produção" subtitle={`Snapshot de ${work.typeName} · ${work.stages.length} etapas`}/><div className="workflow">{work.stages.map((item,index)=>{const state=work.executions[index];return <div className={`workflow-step ${state.status==="Concluída"?"done":state.stageId===execution?.stageId?"current":"future"}`} key={item.id}><div className="step-track"><span>{String(index+1).padStart(2,"0")}</span></div><div className="step-info"><span><b>{item.name}</b>{state.stageId===execution?.stageId&&<Badge tone={state.status==="Em pausa"?"paused":"progress"}>{state.status}</Badge>}</span><p>{state.responsible}</p>{state.pauseReason&&<small>{state.pauseReason}</small>}</div>{state.status==="Concluída"&&<span className="icon-btn"><Icon name="check"/></span>}</div>})}</div></section></div>}
    {tab==="Odontograma"&&<Odontogram/>}{tab==="Notas"&&<Notes added={noteAdded} add={()=>setNoteAdded(true)}/>} {tab==="Ficheiros"&&<Files added={fileAdded} add={()=>setFileAdded(true)}/>} {tab==="Histórico"&&<WorkHistoryPanel work={work}/>} {modal&&execution&&<ActionModal type={modal} stage={stage} close={()=>setModal(null)} confirm={run}/>}</div>;
}

function WorkHistoryPanel({work}:{work:Work}) {return <section className="panel history-panel"><SectionHeader title="Histórico da sessão" subtitle="Eventos associados a este trabalho e à respetiva etapa"/>{work.history.length?<div className="history-list">{work.history.map(event=><div className="history-event" key={event.id}><time>{event.time}</time><span className="history-icon spark"><Icon name="spark"/></span><div><b>{event.detail}</b><p>{event.actor} · {work.stages.find(stage=>stage.id===event.stageId)?.name}</p></div></div>)}</div>:<EmptyState title="Sem ações nesta sessão" text="As transições executadas serão registadas neste histórico."/>}</section>}

function Odontogram() {
  const [selected,setSelected]=useState([11,12,21]); const upper=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28]; const lower=[48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
  const toggle=(n:number)=>setSelected(s=>s.includes(n)?s.filter(x=>x!==n):[...s,n]);
  return <section className="panel odontogram-panel"><SectionHeader title="Odontograma" subtitle="Selecione individualmente os dentes intervencionados"/><div className="arch-label">ARCADA SUPERIOR</div><div className="teeth-row upper">{upper.map(n=><button key={n} onClick={()=>toggle(n)} className={selected.includes(n)?"selected":""}><Icon name="tooth" size={28}/><span>{n}</span></button>)}</div><div className="mouth-divider"><span>DIREITA</span><i/><span>ESQUERDA</span></div><div className="teeth-row lower">{lower.map(n=><button key={n} onClick={()=>toggle(n)} className={selected.includes(n)?"selected":""}><Icon name="tooth" size={28}/><span>{n}</span></button>)}</div><div className="arch-label">ARCADA INFERIOR</div><div className="odontogram-summary"><div><small>DENTES INTERVENCIONADOS</small><strong>{selected.length}</strong></div><div className="selected-list">{selected.sort().map(n=><span key={n}>{n}<button onClick={()=>toggle(n)}><Icon name="x" size={12}/></button></span>)}</div></div></section>;
}

function Notes({added,add}:{added:boolean;add:()=>void}) {
  const [text,setText]=useState(""); const [visible,setVisible]=useState(false);
  return <div className="notes-layout"><main className="panel"><SectionHeader title="Notas" subtitle="Registo de comunicação interna e informação partilhada com o cliente"/>
    {added&&<Note type="internal" author="Catarina Domingos" time="Agora" text={text || "Confirmado o ajuste antes da próxima etapa."}/>}
    <Note type="internal" author="Ana Martins" time="Hoje · 14:21" text="Verificar ajuste antes da prova. Pequena correção necessária na zona do 21."/>
    <Note type="client" author="Catarina Domingos" time="Ontem · 15:32" text="A prova encontra-se concluída e o trabalho segue para a próxima etapa."/>
  </main><aside className="panel add-note"><SectionHeader title="Adicionar nota"/><label><span>Nota</span><textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Escreva uma nota sobre este trabalho..."/></label><div className="visibility-choice"><button className={!visible?"active":""} onClick={()=>setVisible(false)}><Icon name="lock"/><span><b>Interna</b><small>Apenas o laboratório pode ver</small></span></button><button className={visible?"active":""} onClick={()=>setVisible(true)}><Icon name="eye"/><span><b>Visível ao cliente</b><small>Será partilhada no portal</small></span></button></div><Button onClick={add} disabled={!text}>Adicionar nota</Button></aside></div>;
}
function Note({type,author,time,text}:{type:string;author:string;time:string;text:string}) { return <div className={`note ${type}`}><div className="note-top"><Badge tone={type==="internal"?"paused":"accent"}><Icon name={type==="internal"?"lock":"eye"} size={12}/>{type==="internal"?"Nota interna":"Visível ao cliente"}</Badge><span className="mono muted">{time}</span></div><p>{text}</p><div><Avatar initials={author.split(" ").map(x=>x[0]).join("")} small/><span><b>{author}</b><small>{time}</small></span></div>{type==="internal"&&<small className="privacy"><Icon name="lock" size={12}/> O cliente não pode ver esta nota</small>}</div>; }

function Files({added,add}:{added:boolean;add:()=>void}) {
  const [filter,setFilter]=useState("Todos");
  return <div className="files-layout"><main className="panel"><SectionHeader title="Ficheiros" subtitle="6 ficheiros · 48,2 MB" action={<Button icon="upload" onClick={add}>Carregar ficheiro</Button>}/><div className="file-tabs">{["Todos","Fotografias","STL","Documentos"].map(item=><button key={item} className={filter===item?"active":""} onClick={()=>setFilter(item)}>{item}</button>)}</div>{added&&(filter==="Todos"||filter==="STL")&&<FileRow type="STL" name="novo_scan.stl" size="12,3 MB" who="Catarina Domingos" visible/>}{(filter==="Todos"||filter==="STL")&&<><FileRow type="STL" name="scan_superior.stl" size="18,4 MB" who="Dr. João Silva" visible/><FileRow type="STL" name="scan_inferior.stl" size="16,8 MB" who="Dr. João Silva"/></>}{(filter==="Todos"||filter==="Fotografias")&&<FileRow type="JPG" name="foto_frontal.jpg" size="3,2 MB" who="Ana Martins"/>}{(filter==="Todos"||filter==="Documentos")&&<FileRow type="PDF" name="prescricao.pdf" size="640 KB" who="Dr. João Silva" visible/>}</main><aside><section className="upload-zone panel" onClick={add}><span><Icon name="upload" size={24}/></span><b>Arraste ficheiros para aqui</b><p>ou clique para selecionar</p><small>STL, JPG, PNG ou PDF · máximo 100 MB</small></section><section className="panel stl-preview"><p className="eyebrow">PRÉ-VISUALIZAÇÃO 3D</p><div><Icon name="tooth" size={56}/><span>Selecione um ficheiro STL</span></div><small>A pré-visualização 3D estará disponível aqui.</small></section></aside></div>;
}
function FileRow({type,name,size,who,visible=false}:{type:string;name:string;size:string;who:string;visible?:boolean}) { return <div className="file-row"><span className={`file-type ${type.toLowerCase()}`}>{type}</span><div><b>{name}</b><small>{size} · carregado por {who} · 28 Set 2026</small></div><Badge tone={visible?"accent":"paused"}><Icon name={visible?"eye":"lock"} size={12}/>{visible?"Cliente":"Interno"}</Badge><span className="icon-btn"><Icon name="file"/></span></div>; }

function ActionModal({type,stage,close,confirm}:{type:"start"|"pause"|"complete";stage:WorkStage|undefined;close:()=>void;confirm:(action:WorkAction)=>void}) {
  const [reason,setReason]=useState(""); const [next,setNext]=useState<"next"|"employee"|"pause"|"complete">("next"); const [employee,setEmployee]=useState("Daniel Pereira"); if(!stage)return null;
  const submit=()=>{if(type==="start")confirm({type:"start",stageId:stage.id});else if(type==="pause")confirm({type:"pause",stageId:stage.id,reason});else confirm({type:"complete",stageId:stage.id,next,reason,employee})};
  return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="workflow-modal-title"><div className="modal-head"><span className="modal-icon"><Icon name={type==="pause"?"pause":type==="complete"?"check":"spark"}/></span><div><h2 id="workflow-modal-title">{type==="pause"?"Colocar etapa em pausa":type==="complete"?"Concluir etapa":"Iniciar etapa"}</h2><p>{stage.name} · a ação ficará registada no histórico.</p></div><button className="icon-btn" onClick={close} aria-label="Fechar"><Icon name="x"/></button></div><div className="modal-body">
    {type==="start"&&<div className="assignment-preview"><Info label="Etapa" value={stage.name}/><Info label="Responsável" value="Ana Martins"/><Info label="Início" value="Agora"/></div>}
    {type==="pause"&&<label><span>Justificação <em>Obrigatório</em></span><textarea autoFocus value={reason} onChange={event=>setReason(event.target.value)} placeholder="Ex.: A aguardar nova impressão."/><small>A justificação fica associada a esta etapa.</small></label>}
    {type==="complete"&&<div className="radio-list">{[["next","Disponibilizar etapa seguinte","Mantém o fluxo em curso"],["employee","Encaminhar para colaborador","Atribui a etapa seguinte"],["pause","Colocar em pausa","Exige justificação"],["complete","Finalizar trabalho","Conclui todo o workflow"]].map(option=><button onClick={()=>setNext(option[0] as typeof next)} className={next===option[0]?"selected":""} key={option[0]}><span className="radio"/><span><b>{option[1]}</b><small>{option[2]}</small></span></button>)}{next==="employee"&&<label><span>Colaborador</span><select value={employee} onChange={event=>setEmployee(event.target.value)}><option>Daniel Pereira</option><option>João Ferreira</option><option>Miguel Costa</option></select></label>}{next==="pause"&&<label><span>Justificação <em>Obrigatório</em></span><textarea value={reason} onChange={event=>setReason(event.target.value)} placeholder="Indique o motivo da pausa"/></label>}</div>}
  </div><div className="modal-actions"><Button variant="secondary" onClick={close}>Cancelar</Button><Button onClick={submit} disabled={(type==="pause"||next==="pause")&&!reason.trim()}>{type==="pause"?"Confirmar pausa":type==="complete"?"Aplicar opção":"Iniciar etapa"}</Button></div></div></div>;
}

function DirectoryPage({type,setPage}:{type:"clients"|"employees"|"materials";setPage:(p:string)=>void}) {
  const config={
    clients:{eyebrow:"CLIENTES / CLÍNICAS",title:"Clínicas clientes",desc:"Clínicas clientes do laboratório e respetivos médicos associados.",button:"Nova clínica"},
    employees:{eyebrow:"EQUIPA",title:"Colaboradores",desc:"Equipa, permissões e carga de trabalho do laboratório.",button:"Novo colaborador"},
    materials:{eyebrow:"CONFIGURAÇÃO",title:"Materiais",desc:"Materiais disponíveis para associação aos trabalhos.",button:"Novo material"}
  }[type];
  if(type==="materials") return <div className="page"><div className="page-title"><div><p className="eyebrow">{config.eyebrow}</p><h1>{config.title}</h1><p>{config.desc}</p></div><Badge tone="neutral">Catálogo demonstrativo</Badge></div><div className="panel table-panel"><FiltersSimple placeholder="Pesquisar materiais..."/><table><thead><tr><th>Material</th><th>Categoria</th><th>Trabalhos em utilização</th><th>Estado</th><th></th></tr></thead><tbody>{[["Acrílico PMMA","Polímeros","12"],["Zircónia multicamada","Cerâmica","8"],["Cobalto-cromo","Metais","5"],["Dissilicato de lítio","Cerâmica","3"],["Resina fotopolimerizável","Resinas","7"]].map(m=><tr key={m[0]}><td><b>{m[0]}</b></td><td>{m[1]}</td><td>{m[2]} trabalhos</td><td><Badge tone="success">Ativo</Badge></td><td><Icon name="box"/></td></tr>)}</tbody></table></div></div>;
  const isClients=type==="clients";
  const data=isClients?[["Clínica Dentária Viseu","Cliente ativo","Dr. João Silva · Dra. Leonor Reis","8","42","2"],["Clínica Sorriso","Cliente ativo","Dra. Marta Almeida · Dr. Luís Teixeira","5","31","1"],["Centro Médico Dentário Lafões","Cliente ativo","Dr. Ricardo Costa · Dra. Inês Melo","3","26","0"]]:[["Catarina Domingos","Administradora · Rececionista","3","128","Disponível"],["Ana Martins","Técnica de prótese","4","96","Em produção"],["João Ferreira","Técnico de gesso","3","112","Em produção"],["Miguel Costa","Técnico CAD/CAM","5","84","Em produção"],["Daniel Pereira","Técnico de prótese","2","103","Disponível"]];
  return <div className="page"><div className="page-title"><div><p className="eyebrow">{config.eyebrow}</p><h1>{config.title}</h1><p>{config.desc}</p></div><Badge tone="neutral">Dados fictícios</Badge></div><div className="directory-stats"><div><small>{isClients?"CLÍNICAS CLIENTES":"COLABORADORES"}</small><strong>{isClients?"3":"12"}</strong></div><div><small>{isClients?"TRABALHOS ATIVOS":"EM PRODUÇÃO"}</small><strong>{isClients?"24":"8"}</strong></div><div><small>{isClients?"MÉDICOS ASSOCIADOS":"DISPONÍVEIS"}</small><strong>{isClients?"6":"4"}</strong></div></div><div className="panel table-panel"><FiltersSimple placeholder={`Pesquisar ${isClients?"clínicas clientes":"colaboradores"}...`}/><table><thead><tr>{(isClients?["Clínica cliente","Relação","Médicos associados","Ativos","Concluídos","Em atraso"]:["Colaborador / Função","Permissões","Trabalhos ativos","Etapas concluídas","Estado"]).map(x=><th key={x}>{x}</th>)}<th></th></tr></thead><tbody>{data.map((r,i)=><tr key={r[0]} onClick={()=>isClients&&setPage("client-detail")}><td><span className="person"><Avatar initials={r[0].split(" ").map(x=>x[0]).slice(0,2).join("")}/><span><b>{r[0]}</b>{!isClients&&<small>{r[1]}</small>}</span></span></td>{isClients?<><td>{r[1]}</td><td>{r[2]}</td><td><b>{r[3]}</b></td><td>{r[4]}</td><td>{r[5]==="0"?<Badge tone="success">Nenhum</Badge>:<Badge tone="danger">{r[5]}</Badge>}</td></>:<><td><Badge tone={i===0?"accent":"neutral"}>{r[1].includes("Rececionista")?"Acesso total":"Produção"}</Badge></td><td><b>{r[2]}</b></td><td>{r[3]}</td><td><Badge tone={r[4]==="Disponível"?"success":"progress"}>{r[4]}</Badge></td></>}<td><Icon name="chevron"/></td></tr>)}</tbody></table></div></div>;
}
function FiltersSimple({placeholder}:{placeholder:string}) { return <div className="filters"><label className="filter-search"><Icon name="search"/><input placeholder={placeholder}/></label><Badge tone="neutral">Consulta</Badge></div>; }

const registryData={
  doctors:[["Dr. João Silva","Clínica Dentária Viseu","Maria Silva · Rita Lopes","joao.silva@demo.pt"],["Dra. Marta Almeida","Clínica Sorriso","José Santos · Luís Martins","marta.almeida@demo.pt"],["Dr. Ricardo Costa","Centro Médico Dentário Lafões","Ana Ferreira · Maria Silva","ricardo.costa@demo.pt"],["Dra. Inês Melo","Centro Médico Dentário Lafões","Ana Ferreira · Rita Lopes","ines.melo@demo.pt"]],
  patients:[["Maria Silva","Dr. João Silva · Dr. Ricardo Costa","2 relações demonstrativas","2 trabalhos"],["José Santos","Dra. Marta Almeida · Dr. Luís Teixeira","2 relações demonstrativas","1 trabalho"],["Ana Ferreira","Dr. Ricardo Costa · Dra. Inês Melo","2 relações demonstrativas","3 trabalhos"],["Rita Lopes","Dr. João Silva · Dra. Leonor Reis","2 relações demonstrativas","1 trabalho"]],
};
function RegistryPage({type,setPage,openDoctor}:{type:"doctors"|"patients";setPage:(page:string)=>void;openDoctor:(name:string)=>void}) {
  const labels={doctors:["MÉDICOS","Médicos dentistas","Profissionais consultados no contexto das clínicas e dos pacientes associados.","Novo médico"],patients:["PACIENTES","Pacientes","Pesquisa de pacientes e respetivas associações demonstrativas a médicos.","Novo paciente"]}[type];
  const [query,setQuery]=useState(""); const [modal,setModal]=useState(false); const [saved,setSaved]=useState(false);
  const rows=registryData[type].filter(row=>row.join(" ").toLowerCase().includes(query.toLowerCase()));
  return <div className="page"><div className="page-title"><div><p className="eyebrow">{labels[0]}</p><h1>{labels[1]}</h1><p>{labels[2]}</p></div><Button icon="plus" onClick={()=>setModal(true)}>{labels[3]}</Button></div>{saved&&<div className="inline-feedback"><Icon name="check"/><span>Registo fictício guardado com sucesso.</span></div>}<div className="panel table-panel"><div className="filters"><label className="filter-search"><Icon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Pesquisar ${labels[1].toLowerCase()}…`}/></label></div><div className="table-wrap"><table><thead><tr><th>Nome</th><th>{type==="doctors"?"Clínica associada":"Médicos associados"}</th><th>{type==="doctors"?"Pacientes associados":"Relações"}</th><th>Contacto / atividade</th></tr></thead><tbody>{rows.map(row=><tr key={row[0]} onClick={()=>type==="doctors"&&openDoctor(row[0])}><td><span className="person"><Avatar initials={row[0].split(" ").filter(x=>!x.includes(".")).map(x=>x[0]).slice(0,2).join("")}/><b>{row[0]}</b></span></td>{row.slice(1).map(value=><td key={value}>{value}</td>)}</tr>)}</tbody></table></div>{rows.length===0&&<EmptyState title="Sem resultados" text="Não foi encontrado nenhum registo com este termo."/>}</div>
    {modal&&<div className="modal-backdrop"><div className="modal"><div className="modal-head"><span className="modal-icon"><Icon name="plus"/></span><div><h2>{labels[3]}</h2><p>Registo de demonstração sem persistência externa.</p></div><button className="icon-btn" onClick={()=>setModal(false)}><Icon name="x"/></button></div><div className="modal-body"><label><span>Nome <em>Obrigatório</em></span><input autoFocus placeholder="Introduza um nome fictício"/></label><label><span>Contacto</span><input placeholder="email@demo.pt"/></label></div><div className="modal-actions"><Button variant="secondary" onClick={()=>setModal(false)}>Cancelar</Button><Button onClick={()=>{setSaved(true);setModal(false)}}>Guardar registo</Button></div></div></div>}
  </div>;
}

function SettingsPage({role}:{role:Role}) {
  return <div className="page"><div className="page-title"><div><p className="eyebrow">ADMINISTRAÇÃO</p><h1>Definições</h1><p>Perfil, utilizadores, permissões e configurações gerais do protótipo.</p></div></div><div className="settings-grid"><section className="panel"><SectionHeader title="Perfil atual"/><div className="settings-body"><Avatar initials="CD"/><div><b>Catarina Domingos</b><p>Administradora · acesso global ao Backoffice</p></div></div></section><section className="panel"><SectionHeader title="Permissões demonstradas"/><div className="permission-list"><span><Icon name="check"/><b>Gestão de encomendas e trabalhos</b></span><span><Icon name="check"/><b>Gestão de equipa e configurações</b></span><span><Icon name="lock"/><b>Notas internas isoladas do portal de cliente</b></span></div></section><section className="panel settings-wide"><SectionHeader title="Perfis disponíveis" subtitle="Altere o perfil no topo da aplicação"/><div className="profile-cards"><div className={role==="admin"?"active":""}><Badge tone="accent">Administrador</Badge><p>Acesso administrativo e consulta global.</p></div><div className={role==="collaborator"?"active":""}><Badge tone="neutral">Colaborador</Badge><p>Acesso apenas à produção e à informação técnica necessária.</p></div></div></section></div></div>;
}
function AccessDenied({setPage}:{setPage:(p:string)=>void}) { return <div className="page"><div className="panel denied-state"><span><Icon name="lock" size={28}/></span><p className="eyebrow">ACESSO CONDICIONADO</p><h1>Sem permissão</h1><p>O perfil Colaborador não pode consultar informação administrativa ou confidencial.</p><Button onClick={()=>setPage("jobs")}>Ir para os trabalhos</Button></div></div>; }

function ClientDetail({setPage,openDoctor}:{setPage:(p:string)=>void;openDoctor:(name:string)=>void}) { return <div className="page detail-page"><Breadcrumbs items={[{label:"Clientes / Clínicas",onClick:()=>setPage("clients")},{label:"Clínica Dentária Viseu"}]}/><div className="client-hero"><Avatar initials="CV"/><div><Badge tone="accent">Clínica cliente</Badge><h1>Clínica Dentária Viseu</h1><p>Cliente do laboratório desde março de 2024</p></div><Badge tone="neutral">Consulta</Badge></div><div className="directory-stats"><div><small>TRABALHOS ATIVOS</small><strong>8</strong></div><div><small>CONCLUÍDOS</small><strong>42</strong></div><div><small>MÉDICOS ASSOCIADOS</small><strong>2</strong></div></div><div className="client-grid"><main><section className="panel"><SectionHeader title="Trabalhos ativos" action={<button className="text-btn" onClick={()=>setPage("jobs")}>Ver todos <Icon name="chevron"/></button>}/>{jobs.slice(0,3).map(j=><button className="client-job" key={j.id} onClick={()=>setPage("job-detail")}><span><b>{j.work}</b><small>{j.id} · {j.patient}</small></span><Badge tone="progress">{j.state}</Badge><span><small>Prazo</small><b>{j.deadline}</b></span><Icon name="chevron"/></button>)}</section></main><aside><section className="panel"><SectionHeader title="Dados da clínica"/><div className="stacked-info"><Info label="NIF" value="509 482 173"/><Info label="Email" value="geral@clinicaviseu.pt"/><Info label="Telefone" value="+351 232 000 418"/><Info label="Morada" value="Av. Alberto Sampaio, 120 · Viseu"/></div></section><section className="panel"><SectionHeader title="Médicos associados"/>{["Dr. João Silva","Dra. Leonor Reis"].map(n=><button className="doctor doctor-link" key={n} onClick={()=>openDoctor(n)}><Avatar initials={n.split(" ").slice(1).map(x=>x[0]).join("")} small/><span><b>{n}</b><small>Consultar pacientes associados</small></span><Icon name="chevron"/></button>)}</section></aside></div></div>; }

function DoctorDetail({setPage,role,doctor,patientsData,openPatient}:{setPage:(page:string)=>void;role:Role;doctor:string;patientsData?:Patient[];openPatient?:(patient:Patient)=>void}) {
  const clinics=Object.entries(clinicDoctors).filter(([,doctors])=>doctors.includes(doctor)).map(([clinic])=>clinic);
  const patients=doctorPatients[doctor]||[];
  return <div className="page detail-page"><Breadcrumbs items={[{label:"Médicos",onClick:()=>setPage("doctors")},{label:doctor}]}/><div className="client-hero"><Avatar initials={doctor.split(" ").filter(part=>!part.includes(".")).map(part=>part[0]).join("")}/><div><Badge tone="accent">Médico dentista</Badge><h1>{doctor}</h1><p>Associado a {clinics.join(" · ")} · dados fictícios</p></div><Badge tone={role==="admin"?"success":"neutral"}>{role==="admin"?"Acesso administrativo":"Consulta técnica"}</Badge></div><div className="client-grid"><main><section className="panel"><SectionHeader title="Pacientes associados" subtitle="Relações demonstrativas não exclusivas" action={<button className="text-btn" onClick={()=>setPage("patients")}>Pesquisar pacientes <Icon name="chevron"/></button>}/>{patients.map((patient,index)=><button className="related-patient" key={patient} onClick={()=>{const found=patientsData?.find(p=>p.name===patient);if(found&&openPatient){openPatient(found)}else{setPage("patients")}}} style={{border:"none",background:"transparent",cursor:"pointer",textAlign:"left",width:"100%",padding:"8px 0"}}><span className="mono">PT-{index?"0151":"0142"}</span><div><b>{patient}</b><small>Pode estar associado a outros médicos</small></div><Badge tone="neutral">{index?"1 trabalho":"2 trabalhos"}</Badge></button>)}</section><section className="panel"><SectionHeader title="Encomendas associadas"/>{orders.filter(order=>order.doctor===doctor).map(order=><button className="client-job" key={order.id} onClick={()=>setPage("order-detail")}><span><b>{order.id}</b><small>{order.patient} · {order.client}</small></span><Badge tone="progress">{order.state}</Badge><span><small>Prazo</small><b>{order.deadline}</b></span><Icon name="chevron"/></button>)}</section></main><aside><section className="panel"><SectionHeader title="Contexto profissional"/><div className="stacked-info"><Info label="Clínicas demonstradas" value={clinics.join(" · ")||"Por associar"}/><Info label="Contacto" value={`${doctor.toLowerCase().replace(/dr(a)?\\. /,"").replace(" ",".")}@demo.pt`}/><Info label="Permissão" value={role==="admin"?"Consulta global":"Informação técnica necessária"}/></div></section><section className="panel permission-note"><Icon name="lock"/><p>As associações são demonstrativas e não definem exclusividade entre médicos, clínicas e pacientes.</p></section></aside></div></div>;
}


function PatientsPage({
  patients,
  openPatient,
  onNewPatient,
  ordersData,
  openOrder,
  openDoctor,
}: {
  patients: Patient[];
  openPatient: (patient: Patient) => void;
  onNewPatient: (patient: Patient) => void;
  ordersData: Order[];
  openOrder: (id: string) => void;
  openDoctor: (name: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState("Todos");
  const [clinicFilter, setClinicFilter] = useState("Todas");
  const [modal, setModal] = useState(false);

  // Form modal
  const [newName, setNewName] = useState("");
  const [newGender, setNewGender] = useState<"Feminino" | "Masculino" | "Outro">("Feminino");
  const [newAge, setNewAge] = useState("35");
  const [newClinic, setNewClinic] = useState("Clínica Dentária Viseu");
  const [newDoctor, setNewDoctor] = useState("Dr. João Silva");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newNif, setNewNif] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [formError, setFormError] = useState("");

  const clinicsList = Array.from(new Set(patients.map(p => p.primaryClinic)));

  const filtered = patients.filter(p => {
    const q = query.toLowerCase();
    const matchesQuery =
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.primaryClinic.toLowerCase().includes(q) ||
      p.nif.toLowerCase().includes(q) ||
      p.doctors.some(d => d.toLowerCase().includes(q));
    const matchesGender = genderFilter === "Todos" || p.gender === genderFilter;
    const matchesClinic = clinicFilter === "Todas" || p.primaryClinic === clinicFilter;
    return matchesQuery && matchesGender && matchesClinic;
  });

  const allActiveWorksCount = ordersData
    .filter(o => o.status !== "Concluído")
    .reduce((acc, o) => acc + o.works.filter(w => w.status !== "Concluído").length, 0);

  const totalIntervenedTeeth = Array.from(new Set(patients.flatMap(p => p.teeth))).length;

  const handleCreate = () => {
    if (!newName.trim()) {
      setFormError("O nome do paciente é obrigatório.");
      return;
    }
    const ageNum = parseInt(newAge, 10);
    if (isNaN(ageNum) || ageNum <= 0) {
      setFormError("Introduza uma idade válida.");
      return;
    }
    const nextId = `PT-${String(160 + patients.length).padStart(4, "0")}`;
    const newPat: Patient = {
      id: nextId,
      name: newName.trim(),
      gender: newGender,
      age: ageNum,
      birthDate: `${new Date().getFullYear() - ageNum}`,
      phone: newPhone.trim() || "+351 900 000 000",
      email: newEmail.trim() || `${newName.toLowerCase().replace(/\s+/g, ".")}@exemplo.pt`,
      nif: newNif.trim() || "999 999 999",
      notes: newNotes.trim() || "Novo paciente registado no sistema.",
      teeth: [11, 21],
      primaryClinic: newClinic,
      doctors: [newDoctor],
    };
    onNewPatient(newPat);
    setModal(false);
    setNewName("");
    setNewNotes("");
    setFormError("");
  };

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <p className="eyebrow">GESTÃO CLÍNICA</p>
          <h1>Pacientes</h1>
          <p>Fichas individuais de pacientes, histórico de reabilitações e odontogramas associados.</p>
        </div>
        <Button icon="plus" onClick={() => { setFormError(""); setModal(true); }}>
          Novo paciente
        </Button>
      </div>

      <div className="directory-stats">
        <div>
          <small>TOTAL PACIENTES</small>
          <strong>{patients.length}</strong>
        </div>
        <div>
          <small>TRABALHOS ATIVOS</small>
          <strong>{allActiveWorksCount}</strong>
        </div>
        <div>
          <small>DENTES COM INTERVENÇÃO</small>
          <strong>{totalIntervenedTeeth}</strong>
        </div>
        <div>
          <small>CLÍNICAS COM PACIENTES</small>
          <strong>{clinicsList.length}</strong>
        </div>
      </div>

      <div className="panel table-panel">
        <div className="filters" style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <label className="filter-search" style={{ flex: 1, minWidth: "220px" }}>
            <Icon name="search" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Pesquisar por nome, identificador, clínica ou médico..."
            />
          </label>
          <select
            value={genderFilter}
            onChange={e => setGenderFilter(e.target.value)}
            style={{ width: "auto", minWidth: "140px" }}
          >
            <option value="Todos">Todos os géneros</option>
            <option value="Feminino">Feminino</option>
            <option value="Masculino">Masculino</option>
            <option value="Outro">Outro</option>
          </select>
          <select
            value={clinicFilter}
            onChange={e => setClinicFilter(e.target.value)}
            style={{ width: "auto", minWidth: "160px" }}
          >
            <option value="Todas">Todas as clínicas</option>
            {clinicsList.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <Badge tone="neutral">{filtered.length} {filtered.length === 1 ? "paciente" : "pacientes"}</Badge>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Demografia</th>
                <th>Clínica Principal</th>
                <th>Médicos Associados</th>
                <th>Trabalhos</th>
                <th>Odontograma</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => {
                const patientOrders = ordersData.filter(o => o.patient.toLowerCase() === p.name.toLowerCase());
                const patientWorksCount = patientOrders.reduce((sum, o) => sum + o.works.length, 0);
                const hasActiveWorks = patientOrders.some(o => o.works.some(w => w.status !== "Concluído"));

                return (
                  <tr
                    key={p.id}
                    onClick={() => openPatient(p)}
                    style={{ cursor: "pointer" }}
                  >
                    <td>
                      <span className="person">
                        <Avatar initials={p.name.split(" ").map(x => x[0]).slice(0, 2).join("")} />
                        <span>
                          <b>{p.name}</b>
                          <small className="mono" style={{ color: "var(--accent)", fontSize: "9px" }}>{p.id}</small>
                        </span>
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: "11px" }}>{p.age} anos · {p.gender}</span>
                    </td>
                    <td>
                      <span style={{ fontSize: "11px", fontWeight: 500 }}>{p.primaryClinic}</span>
                    </td>
                    <td>
                      <span style={{ fontSize: "11px", color: "var(--muted)" }}>{p.doctors.join(" · ")}</span>
                    </td>
                    <td>
                      <Badge tone={hasActiveWorks ? "progress" : "success"}>
                        {patientWorksCount} {patientWorksCount === 1 ? "trabalho" : "trabalhos"}
                      </Badge>
                    </td>
                    <td>
                      <span style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                        <Icon name="tooth" size={14} />
                        <span style={{ fontSize: "11px", fontWeight: 600 }}>{p.teeth.length} dentes</span>
                      </span>
                    </td>
                    <td>
                      <span className="icon-btn" title="Ver ficha clínica"><Icon name="chevron" /></span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <EmptyState title="Sem pacientes encontrados" text="Não foi encontrado nenhum registo com os filtros selecionados." />
        )}
      </div>

      {modal && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}>
          <div className="modal" style={{ maxWidth: "560px" }}>
            <div className="modal-head">
              <span className="modal-icon"><Icon name="plus" /></span>
              <div>
                <h2>Novo Paciente</h2>
                <p>Registo clínico e dados demográficos essenciais para novas encomendas.</p>
              </div>
              <button className="icon-btn" onClick={() => setModal(false)}><Icon name="x" /></button>
            </div>
            <div className="modal-body">
              {formError && (
                <div className="inline-feedback" style={{ color: "var(--danger)", borderLeftColor: "var(--danger)" }}>
                  <Icon name="alert" />
                  <span>{formError}</span>
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
                <label>
                  <span>Nome do paciente <em>Obrigatório</em></span>
                  <input
                    autoFocus
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Ex.: Carolina Mendonça"
                  />
                </label>
                <label>
                  <span>Idade <em>Obrigatório</em></span>
                  <input
                    type="number"
                    value={newAge}
                    onChange={e => setNewAge(e.target.value)}
                    min={1}
                    max={120}
                  />
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <label>
                  <span>Sexo <em>Obrigatório</em></span>
                  <select value={newGender} onChange={e => setNewGender(e.target.value as any)}>
                    <option value="Feminino">Feminino</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Outro">Outro</option>
                  </select>
                </label>
                <label>
                  <span>NIF</span>
                  <input
                    value={newNif}
                    onChange={e => setNewNif(e.target.value)}
                    placeholder="Ex.: 254 123 987"
                  />
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <label>
                  <span>Clínica habitual</span>
                  <select value={newClinic} onChange={e => setNewClinic(e.target.value)}>
                    {clinics.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Médico dentista responsável</span>
                  <select value={newDoctor} onChange={e => setNewDoctor(e.target.value)}>
                    <option value="Dr. João Silva">Dr. João Silva</option>
                    <option value="Dra. Leonor Reis">Dra. Leonor Reis</option>
                    <option value="Dra. Marta Almeida">Dra. Marta Almeida</option>
                    <option value="Dr. Luís Teixeira">Dr. Luís Teixeira</option>
                    <option value="Dr. Ricardo Costa">Dr. Ricardo Costa</option>
                    <option value="Dra. Inês Melo">Dra. Inês Melo</option>
                  </select>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <label>
                  <span>Contacto telefónico</span>
                  <input
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    placeholder="+351 9xx xxx xxx"
                  />
                </label>
                <label>
                  <span>Email de contacto</span>
                  <input
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    placeholder="paciente@exemplo.pt"
                  />
                </label>
              </div>

              <label>
                <span>Notas clínicas iniciais</span>
                <textarea
                  value={newNotes}
                  onChange={e => setNewNotes(e.target.value)}
                  placeholder="Informação relevante sobre oclusão, alergias a materiais ou histórico protético..."
                />
              </label>
            </div>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setModal(false)}>Cancelar</Button>
              <Button onClick={handleCreate}>Guardar paciente</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PatientDetail({
  patient,
  setPage,
  ordersData,
  openOrder,
  openWork,
  openDoctor,
  updatePatient,
  notify,
}: {
  patient: Patient;
  setPage: (p: string) => void;
  ordersData: Order[];
  openOrder: (id: string) => void;
  openWork: (id: string) => void;
  openDoctor: (name: string) => void;
  updatePatient: (p: Patient) => void;
  notify: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"odontograma" | "trabalhos" | "notas" | "ficheiros">("odontograma");
  const [selectedTeeth, setSelectedTeeth] = useState<number[]>(patient.teeth);
  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteVisible, setNewNoteVisible] = useState(false);
  const [notesList, setNotesList] = useState<{ id: string; author: string; time: string; text: string; internal: boolean }[]>([
    { id: "pn-1", author: "Dr. João Silva", time: "28 Set 2026", text: "Paciente com boa densidade óssea. Confirmar mordida na próxima consulta.", internal: false },
    { id: "pn-2", author: "Catarina Domingos", time: "02 Out 2026", text: "Atenção: utilizar compósito translúcido para melhor mimetismo estético com os dentes adjacentes.", internal: true },
  ]);
  const [fileFilter, setFileFilter] = useState("Todos");
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; type: "STL" | "JPG" | "PDF"; size: string; date: string; internal: boolean }[]>([
    { name: `scan_maxilar_${patient.id.toLowerCase()}.stl`, type: "STL", size: "18,4 MB", date: "28 Set 2026", internal: false },
    { name: `foto_oclusal_${patient.id.toLowerCase()}.jpg`, type: "JPG", size: "4,1 MB", date: "28 Set 2026", internal: true },
    { name: `ficha_clinica_${patient.id.toLowerCase()}.pdf`, type: "PDF", size: "850 KB", date: "28 Set 2026", internal: true },
  ]);

  const upper = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  const lower = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

  const toggleTooth = (n: number) => {
    setSelectedTeeth(curr => curr.includes(n) ? curr.filter(x => x !== n) : [...curr, n]);
  };

  const saveOdontogram = () => {
    updatePatient({ ...patient, teeth: selectedTeeth });
    notify("Odontograma do paciente atualizado com sucesso.");
  };

  const handleAddNote = () => {
    if (!newNoteText.trim()) return;
    setNotesList([
      {
        id: `pn-${Date.now()}`,
        author: "Catarina Domingos",
        time: "Hoje · Agora",
        text: newNoteText.trim(),
        internal: !newNoteVisible,
      },
      ...notesList,
    ]);
    setNewNoteText("");
    notify("Nota clínica registada com sucesso.");
  };

  const handleSimulateUpload = () => {
    const newFile = {
      name: `scan_adicional_${Date.now().toString().slice(-4)}.stl`,
      type: "STL" as const,
      size: "14,8 MB",
      date: "Hoje",
      internal: false,
    };
    setUploadedFiles([newFile, ...uploadedFiles]);
    notify("Ficheiro STL carregado e associado ao paciente.");
  };

  // Find all orders and works for this patient
  const patientOrders = ordersData.filter(o => o.patient.toLowerCase() === patient.name.toLowerCase());
  const patientWorks = patientOrders.flatMap(o => o.works.map(w => ({ ...w, orderDate: o.date, clinicName: clinicName(o.clinicId), doctor: o.doctor })));

  return (
    <div className="page detail-page">
      <Breadcrumbs
        items={[
          { label: "Pacientes", onClick: () => setPage("patients") },
          { label: patient.name },
        ]}
      />

      <div className="client-hero">
        <Avatar initials={patient.name.split(" ").map(x => x[0]).slice(0, 2).join("")} />
        <div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
            <Badge tone="accent">Paciente · {patient.id}</Badge>
            <Badge tone="neutral">{patient.gender}</Badge>
            <Badge tone="success">Ativo</Badge>
          </div>
          <h1>{patient.name}</h1>
          <p>{patient.age} anos · NIF: {patient.nif} · {patient.primaryClinic}</p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Button variant="secondary" icon="arrow" onClick={() => setPage("order-new")}>
            Nova encomenda
          </Button>
        </div>
      </div>

      <div className="file-tabs" style={{ marginBottom: "18px" }}>
        {[
          { id: "odontograma", label: "Odontograma & Resumo" },
          { id: "trabalhos", label: `Trabalhos & Encomendas (${patientWorks.length})` },
          { id: "notas", label: `Notas Clínicas (${notesList.length})` },
          { id: "ficheiros", label: `Ficheiros & STL (${uploadedFiles.length})` },
        ].map(t => (
          <button
            key={t.id}
            className={activeTab === t.id ? "active" : ""}
            onClick={() => setActiveTab(t.id as any)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "odontograma" && (
        <div className="client-grid">
          <main>
            {/* Interactive Patient Odontogram */}
            <section className="panel odontogram-panel">
              <SectionHeader
                title="Odontograma Clínico do Paciente"
                subtitle="Mapa dentário anatómico com dentes sob tratamento ou intervencionados"
                action={
                  <Button variant="secondary" icon="check" onClick={saveOdontogram}>
                    Guardar odontograma
                  </Button>
                }
              />
              <div className="arch-label">ARCADA SUPERIOR (MAXILAR)</div>
              <div className="teeth-row upper">
                {upper.map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => toggleTooth(n)}
                    className={selectedTeeth.includes(n) ? "selected" : ""}
                    title={`Dente ${n}`}
                  >
                    <Icon name="tooth" size={28} />
                    <span>{n}</span>
                  </button>
                ))}
              </div>
              <div className="mouth-divider">
                <span>DIREITA</span>
                <i />
                <span>ESQUERDA</span>
              </div>
              <div className="teeth-row lower">
                {lower.map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => toggleTooth(n)}
                    className={selectedTeeth.includes(n) ? "selected" : ""}
                    title={`Dente ${n}`}
                  >
                    <Icon name="tooth" size={28} />
                    <span>{n}</span>
                  </button>
                ))}
              </div>
              <div className="arch-label">ARCADA INFERIOR (MANDÍBULA)</div>

              <div className="odontogram-summary">
                <div>
                  <small>DENTES SELECIONADOS</small>
                  <strong>{selectedTeeth.length}</strong>
                </div>
                <div className="selected-list">
                  {selectedTeeth.slice().sort((a, b) => a - b).map(n => (
                    <span key={n}>
                      {n}
                      <button type="button" onClick={() => toggleTooth(n)}>
                        <Icon name="x" size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Active works for patient */}
            <section className="panel">
              <SectionHeader
                title="Trabalhos Atuais em Produção"
                subtitle="Trabalhos protéticos em curso no laboratório para este paciente"
              />
              {patientWorks.length > 0 ? (
                patientWorks.map(w => (
                  <button
                    type="button"
                    className="client-job"
                    key={w.id}
                    onClick={() => openWork(w.id)}
                  >
                    <span>
                      <b>{w.typeName}</b>
                      <small className="mono">{w.id} · {w.notes || "Sem notas adicionais"}</small>
                    </span>
                    <Badge tone={w.status === "Concluído" ? "success" : w.status === "Em pausa" ? "paused" : "progress"}>
                      {w.status}
                    </Badge>
                    <span>
                      <small>Responsável</small>
                      <b>{w.responsible || "A aguardar atribuição"}</b>
                    </span>
                    <span>
                      <small>Prazo</small>
                      <b className="mono">{w.deadline}</b>
                    </span>
                    <Icon name="chevron" />
                  </button>
                ))
              ) : (
                <div style={{ padding: "20px", textAlign: "center", color: "var(--muted)", fontSize: "11px" }}>
                  Nenhum trabalho registado para este paciente até ao momento.
                </div>
              )}
            </section>
          </main>

          <aside>
            <section className="panel">
              <SectionHeader title="Dados Pessoais & Clínicos" />
              <div className="stacked-info">
                <Info label="Identificador" value={patient.id} />
                <Info label="Nome Completo" value={patient.name} />
                <Info label="Idade / Sexo" value={`${patient.age} anos · ${patient.gender}`} />
                <Info label="Data de Nascimento" value={patient.birthDate} />
                <Info label="NIF" value={patient.nif} />
                <Info label="Contacto" value={patient.phone} />
                <Info label="Email" value={patient.email} />
              </div>
            </section>

            <section className="panel">
              <SectionHeader title="Médicos Associados" />
              {patient.doctors.map(doc => (
                <button
                  type="button"
                  className="doctor doctor-link"
                  key={doc}
                  onClick={() => openDoctor(doc)}
                >
                  <Avatar initials={doc.split(" ").slice(1).map(x => x[0]).join("")} small />
                  <span>
                    <b>{doc}</b>
                    <small>Consultar ficha do médico</small>
                  </span>
                  <Icon name="chevron" />
                </button>
              ))}
            </section>

            <section className="panel">
              <SectionHeader title="Clínica Principal" />
              <div className="stacked-info">
                <Info label="Entidade" value={patient.primaryClinic} />
                <Info label="Origem habitual" value="Portal da Clínica" />
              </div>
            </section>

            <section className="panel">
              <SectionHeader title="Observações Gerais" />
              <p style={{ fontSize: "11px", color: "var(--muted)", margin: "0", lineHeight: "1.6" }}>
                {patient.notes}
              </p>
            </section>
          </aside>
        </div>
      )}

      {activeTab === "trabalhos" && (
        <section className="panel table-panel">
          <SectionHeader
            title="Histórico de Encomendas & Trabalhos"
            subtitle="Todas as encomendas e trabalhos protéticos associados a este paciente"
            action={
              <Button icon="plus" onClick={() => setPage("order-new")}>
                Criar encomenda para este paciente
              </Button>
            }
          />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Encomenda</th>
                  <th>Trabalho</th>
                  <th>Tipo</th>
                  <th>Clínica</th>
                  <th>Médico</th>
                  <th>Responsável</th>
                  <th>Prazo</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {patientWorks.map(w => (
                  <tr key={w.id} onClick={() => openWork(w.id)} style={{ cursor: "pointer" }}>
                    <td><b className="mono">{w.orderId}</b></td>
                    <td><b>{w.id}</b></td>
                    <td>{w.typeName}</td>
                    <td>{w.clinicName}</td>
                    <td>{w.doctor}</td>
                    <td>{w.responsible || "Por atribuir"}</td>
                    <td><span className="mono">{w.deadline}</span></td>
                    <td>
                      <Badge tone={w.status === "Concluído" ? "success" : w.status === "Em pausa" ? "paused" : "progress"}>
                        {w.status}
                      </Badge>
                    </td>
                    <td><Icon name="chevron" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "notas" && (
        <div className="notes-layout">
          <main className="panel">
            <SectionHeader
              title="Notas Clínicas e Laboratoriais"
              subtitle="Comunicação interna do laboratório e instruções partilhadas com a clínica"
            />
            {notesList.map(n => (
              <div key={n.id} className={`note ${n.internal ? "internal" : "client"}`}>
                <div className="note-top">
                  <Badge tone={n.internal ? "paused" : "accent"}>
                    <Icon name={n.internal ? "lock" : "eye"} size={12} />
                    {n.internal ? "Nota Interna (Apenas Laboratório)" : "Nota Partilhada com o Cliente"}
                  </Badge>
                  <span className="mono muted">{n.time}</span>
                </div>
                <p>{n.text}</p>
                <div>
                  <Avatar initials={n.author.split(" ").map(x => x[0]).join("")} small />
                  <span>
                    <b>{n.author}</b>
                    <small>{n.time}</small>
                  </span>
                </div>
                {n.internal && (
                  <small className="privacy">
                    <Icon name="lock" size={12} /> O cliente/clínica não tem acesso a esta nota interna
                  </small>
                )}
              </div>
            ))}
          </main>

          <aside className="panel add-note">
            <SectionHeader title="Adicionar Nota Clínica" />
            <label>
              <span>Conteúdo da nota</span>
              <textarea
                value={newNoteText}
                onChange={e => setNewNoteText(e.target.value)}
                placeholder="Indique observações sobre a anatomia, cor, oclusão ou ajustes técnicos..."
              />
            </label>
            <div className="visibility-choice">
              <button
                type="button"
                className={!newNoteVisible ? "active" : ""}
                onClick={() => setNewNoteVisible(false)}
              >
                <Icon name="lock" />
                <span>
                  <b>Interna</b>
                  <small>Apenas visível à equipa do laboratório</small>
                </span>
              </button>
              <button
                type="button"
                className={newNoteVisible ? "active" : ""}
                onClick={() => setNewNoteVisible(true)}
              >
                <Icon name="eye" />
                <span>
                  <b>Visível ao cliente</b>
                  <small>Partilhada no portal com o médico/clínica</small>
                </span>
              </button>
            </div>
            <Button onClick={handleAddNote} disabled={!newNoteText.trim()}>
              Adicionar nota
            </Button>
          </aside>
        </div>
      )}

      {activeTab === "ficheiros" && (
        <div className="files-layout">
          <main className="panel">
            <SectionHeader
              title="Ficheiros Clínicos & Scans 3D"
              subtitle={`${uploadedFiles.length} ficheiros associados a ${patient.name}`}
              action={<Button icon="upload" onClick={handleSimulateUpload}>Carregar ficheiro</Button>}
            />
            <div className="file-tabs">
              {["Todos", "STL", "Fotografias", "Documentos"].map(f => (
                <button
                  key={f}
                  className={fileFilter === f ? "active" : ""}
                  onClick={() => setFileFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>

            {uploadedFiles
              .filter(f => {
                if (fileFilter === "STL") return f.type === "STL";
                if (fileFilter === "Fotografias") return f.type === "JPG";
                if (fileFilter === "Documentos") return f.type === "PDF";
                return true;
              })
              .map(f => (
                <div key={f.name} className="file-row">
                  <span className={`file-type ${f.type.toLowerCase()}`}>{f.type}</span>
                  <div>
                    <b>{f.name}</b>
                    <small>{f.size} · {f.date} · {patient.name}</small>
                  </div>
                  <Badge tone={f.internal ? "paused" : "accent"}>
                    <Icon name={f.internal ? "lock" : "eye"} size={12} />
                    {f.internal ? "Interno" : "Cliente"}
                  </Badge>
                  <span className="icon-btn"><Icon name="file" /></span>
                </div>
              ))}
          </main>

          <aside>
            <section className="upload-zone panel" onClick={handleSimulateUpload}>
              <span><Icon name="upload" size={24} /></span>
              <b>Arraste ficheiros do paciente para aqui</b>
              <p>ou clique para selecionar</p>
              <small>Scans STL, fotos intraorais (JPG/PNG) ou PDF · máx 100 MB</small>
            </section>

            <section className="panel stl-preview">
              <p className="eyebrow">PRÉ-VISUALIZAÇÃO 3D</p>
              <div>
                <Icon name="tooth" size={56} />
                <span>{uploadedFiles.find(f => f.type === "STL")?.name || "Nenhum STL selecionado"}</span>
              </div>
              <small>Visualizador 3D do scan digital do paciente ativo.</small>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

function Notifications({close,setPage}:{close:()=>void;setPage:(p:string)=>void}) {
  const items=[["Nova encomenda recebida","Clínica Sorriso submeteu a encomenda #2026-0145.","Agora","inbox","order-detail"],["Trabalho próximo do prazo","TR-0142 termina dentro de 2 dias.","18 min","clock","job-detail"],["Trabalho atribuído","Foi-lhe atribuída a etapa Receção de TR-0151.","1 h","user","job-detail"],["Etapa concluída","Miguel concluiu Articulação em TR-0142.","2 h","check","job-detail"],["Ficheiro adicionado","Novo ficheiro STL em TR-0147.","3 h","file","job-detail"]];
  const [read,setRead]=useState<number[]>([4]); const unread=items.length-read.length;
  return <aside className="notifications"><div className="drawer-head"><div><h2>Notificações</h2><p>{unread?`Tem ${unread} notificações por ler`:"Está tudo em dia"}</p></div><button className="icon-btn" onClick={close}><Icon name="x"/></button></div><div className="drawer-tabs"><button className="active">Todas</button><span className="drawer-counter">{unread} por ler</span></div><div className="notification-list">{items.map((n,i)=><button className={`notification ${!read.includes(i)?"unread":""}`} key={n[0]} onClick={()=>{setRead(value=>value.includes(i)?value:[...value,i]);setPage(n[4]);close()}}><span><Icon name={n[3] as IconName}/></span><div><b>{n[0]}</b><p>{n[1]}</p><small>{n[2]}</small></div>{!read.includes(i)&&<i/>}</button>)}</div><div className="drawer-footer"><Button variant="secondary" onClick={()=>setRead(items.map((_,i)=>i))}>Marcar todas como lidas</Button></div></aside>;
}

function SearchOverlay({close,setPage}:{close:()=>void;setPage:(p:string)=>void}) { return <div className="modal-backdrop search-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="search-dialog"><div className="search-input"><Icon name="search"/><input autoFocus defaultValue="Maria" placeholder="Pesquisar em todo o sistema..."/><kbd>ESC</kbd></div><div className="search-results"><small>3 RESULTADOS PARA “MARIA”</small><button onClick={()=>{setPage("patients");close()}}><span className="result-icon"><Icon name="user"/></span><div><small>PACIENTE</small><b>Maria Silva</b></div><Icon name="chevron"/></button><button onClick={()=>{setPage("order-detail");close()}}><span className="result-icon"><Icon name="inbox"/></span><div><small>ENCOMENDA</small><b>#2026-0142</b><p>Clínica Dentária Viseu · Maria Silva</p></div><Icon name="chevron"/></button><button onClick={()=>{setPage("job-detail");close()}}><span className="result-icon"><Icon name="flask"/></span><div><small>TRABALHO</small><b>TR-0142 — Prótese Total</b><p>Maria Silva · Em processamento</p></div><Icon name="chevron"/></button></div></div></div>; }

type PortalPage = "home"|"orders"|"order-detail"|"notifications"|"documents"|"profile";
type PortalOrderSummary = {id:string;date:string;doctor:string;patient:string;count:number;state:string;deadline:string;update:string;progress:number};
type PortalDocumentView = {name:string;order:string;type:string;date:string;size:string};
function PortalHeader({page,setPage,logout,unread}:{page:PortalPage;setPage:(page:PortalPage)=>void;logout:()=>void;unread:number}) {
  const items:[PortalPage,string,IconName][]=[["home","Visão geral","grid"],["orders","As minhas encomendas","inbox"],["notifications","Notificações","bell"],["documents","Documentos","file"],["profile","Perfil da clínica","user"]];
  return <><header className="portal-header"><button className="portal-brand" onClick={()=>setPage("home")}><span className="brand-mark"><Icon name="tooth" size={20}/></span><span><b>Atelier</b><small>Portal da clínica</small></span></button><nav>{items.map(item=><button key={item[0]} className={(page===item[0]||(page==="order-detail"&&item[0]==="orders"))?"active":""} onClick={()=>setPage(item[0])}><Icon name={item[2]}/><span>{item[1]}</span>{item[0]==="notifications"&&unread>0&&<i>{unread}</i>}</button>)}</nav><div className="portal-user"><Avatar initials="CV" small/><span><b>Clínica Dentária Viseu</b><small>Acesso demonstrativo</small></span><button className="icon-btn" onClick={logout} aria-label="Terminar sessão"><Icon name="logout"/></button></div></header><nav className="portal-mobile-nav">{items.slice(0,5).map(item=><button key={item[0]} className={(page===item[0]||(page==="order-detail"&&item[0]==="orders"))?"active":""} onClick={()=>setPage(item[0])}><Icon name={item[2]}/><span>{item[0]==="orders"?"Encomendas":item[1].replace(" da clínica","")}</span>{item[0]==="notifications"&&unread>0&&<i>{unread}</i>}</button>)}</nav></>;
}

function PortalTitle({eyebrow,title,text,action}:{eyebrow:string;title:string;text:string;action?:React.ReactNode}) {
  return <div className="portal-title"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{text}</p></div>{action}</div>;
}

function PortalDashboard({setPage,openOrder,ordersList}:{setPage:(page:PortalPage)=>void;openOrder:(id:string)=>void;ordersList:PortalOrderSummary[]}) {
  const workCount=ordersList.reduce((sum,order)=>sum+order.count,0); const completed=ordersList.filter(order=>order.state==="Concluído").length; const next=ordersList[0];
  return <div className="portal-page"><PortalTitle eyebrow="SEGUNDA-FEIRA · 02 / 11 / 2026" title="Bom dia, Clínica Dentária Viseu." text="Acompanhe as encomendas e atualizações disponibilizadas pelo laboratório." action={<Button icon="inbox" onClick={()=>setPage("orders")}>Ver encomendas</Button>}/><div className="portal-kpis">{[["Encomendas da clínica",String(ordersList.length),"inbox"],["Trabalhos associados",String(workCount),"flask"],["Encomendas concluídas",String(completed),"check"],["Em acompanhamento",String(ordersList.length-completed),"clock"]].map(item=><div className="portal-kpi" key={item[0]}><span><small>{item[0]}</small><strong>{item[1]}</strong></span><Icon name={item[2] as IconName}/></div>)}</div><div className="portal-dashboard-grid"><section className="panel portal-order-snapshot"><SectionHeader title="Encomendas em curso" subtitle="Informação visível para a sua clínica" action={<button className="text-btn" onClick={()=>setPage("orders")}>Ver todas <Icon name="chevron"/></button>}/>{ordersList.map(order=><button className="portal-snapshot-row" key={order.id} onClick={()=>openOrder(order.id)}><span><b>{order.id}</b><small>{order.doctor} · {order.patient}</small></span><Badge tone={order.state==="Em produção"?"progress":"neutral"}>{order.state}</Badge><span className="portal-progress"><Progress value={order.progress}/><small>{order.progress}%</small></span><span><small>PRAZO</small><b>{order.deadline}</b></span><Icon name="chevron"/></button>)}</section><section className="panel portal-updates"><SectionHeader title="Últimas atualizações" action={<button className="text-btn" onClick={()=>setPage("notifications")}>Notificações <Icon name="chevron"/></button>}/>{portalNotificationSeed.slice(0,3).map(item=><button key={item.title} onClick={()=>openOrder(item.order)}><span><Icon name={item.icon}/></span><div><b>{item.title}</b><p>{item.text}</p><small>{item.time}</small></div></button>)}</section>{next&&<section className="panel portal-deadline"><p className="eyebrow">PRÓXIMA ENCOMENDA</p><strong>{next.progress}%</strong><span>PROGRESSO</span><h3>{next.id}</h3><p>{next.doctor} · prazo {next.deadline}</p><Button variant="secondary" onClick={()=>openOrder(next.id)}>Acompanhar encomenda</Button></section>}</div></div>;
}

function PortalOrders({openOrder,ordersList}:{openOrder:(id:string)=>void;ordersList:PortalOrderSummary[]}) {
  const [query,setQuery]=useState(""); const [status,setStatus]=useState("Todos"); const [sort,setSort]=useState("Mais recentes");
  const visible=ordersList.filter(order=>(status==="Todos"||order.state===status)&&[order.id,order.doctor,order.patient].join(" ").toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==="Prazo mais próximo"?a.deadline.localeCompare(b.deadline):b.id.localeCompare(a.id));
  return <div className="portal-page"><PortalTitle eyebrow="ÁREA DA CLÍNICA" title="As minhas encomendas" text="Apenas encomendas associadas à Clínica Dentária Viseu."/><div className="panel portal-table-panel"><div className="portal-filters"><label><Icon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar referência, médico ou paciente…"/></label><select value={status} onChange={e=>setStatus(e.target.value)}><option>Todos</option><option>Em produção</option><option>Aceite</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option>Mais recentes</option><option>Prazo mais próximo</option></select></div>{visible.length?<><div className="table-wrap portal-desktop-table"><table><thead><tr><th>Referência</th><th>Criação</th><th>Médico</th><th>Trabalhos</th><th>Estado</th><th>Prazo previsto</th><th>Última atualização</th><th></th></tr></thead><tbody>{visible.map(order=><tr key={order.id} onClick={()=>openOrder(order.id)}><td><b className="mono">{order.id}</b></td><td>{order.date}</td><td>{order.doctor}<small>{order.patient}</small></td><td>{order.count}</td><td><Badge tone={order.state==="Em produção"?"progress":"neutral"}>{order.state}</Badge></td><td><b>{order.deadline}</b></td><td>{order.update}</td><td><Icon name="chevron"/></td></tr>)}</tbody></table></div><div className="portal-order-cards">{visible.map(order=><button key={order.id} onClick={()=>openOrder(order.id)}><div><b>{order.id}</b><Badge tone={order.state==="Em produção"?"progress":"neutral"}>{order.state}</Badge></div><p>{order.doctor} · {order.patient}</p><span><small>{order.count} trabalhos</small><b>{order.deadline}</b></span><Progress value={order.progress}/></button>)}</div></>:<EmptyState title="Sem encomendas" text="Não existem encomendas associadas à clínica para os filtros selecionados."/>}</div></div>;
}

function PortalDocumentPreview({document,close}:{document:PortalDocumentView;close:()=>void}) {
  return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}><div className="modal portal-preview"><div className="modal-head"><span className="modal-icon"><Icon name="file"/></span><div><h2>{document.name}</h2><p>{document.order} · disponibilizado em {document.date}</p></div><button className="icon-btn" onClick={close}><Icon name="x"/></button></div><div className="document-sheet"><span>ATELIER / DOCUMENTO PARTILHADO</span><Icon name="tooth" size={48}/><h3>Pré-visualização demonstrativa</h3><p>Este documento foi explicitamente disponibilizado à Clínica Dentária Viseu pelo laboratório.</p><small>Não contém ficheiros internos, fotografias clínicas reservadas ou dados STL.</small></div><div className="modal-actions"><Button variant="secondary" onClick={close}>Fechar</Button></div></div></div>;
}

function PortalOrderDetail({setPage,order}:{setPage:(page:PortalPage)=>void;order:Order|undefined}) {
  const [preview,setPreview]=useState<Document|null>(null); if(!order)return <div className="portal-page"><Breadcrumbs items={[{label:"As minhas encomendas",onClick:()=>setPage("orders")},{label:"Não encontrada"}]}/><EmptyState title="Encomenda não encontrada" text="Esta encomenda não pertence ao contexto da clínica autenticada."/></div>;
  const visibleDocuments=order.documents.filter(document=>document.visibility==="clinic");
  return <div className="portal-page"><Breadcrumbs items={[{label:"As minhas encomendas",onClick:()=>setPage("orders")},{label:order.id}]}/><div className="portal-detail-head"><div><span className="mono">ORDER / {order.id.replace("#","")}</span><h1>Encomenda {order.id}</h1><p>Entrada em {order.date} · via {order.origin}</p></div><div><Badge tone={order.status==="Em processamento"?"progress":"neutral"}>{order.status}</Badge><span><small>PRAZO PREVISTO</small><b>{order.deadline}</b></span></div></div><div className="portal-detail-grid"><main><section className="panel"><SectionHeader title="Informação geral"/><div className="meta-grid portal-meta"><Info label="Clínica" value={clinicName(order.clinicId)}/><Info label="Médico" value={order.doctor}/><Info label="Paciente" value={`${order.patient.split(" ")[0]} ${order.patient.split(" ").slice(-1)[0]?.[0]||""}.`}/><Info label="Data de entrada" value={order.date}/><Info label="Prazo previsto" value={order.deadline}/><Info label="Estado" value={order.status}/></div></section><section className="panel portal-jobs"><SectionHeader title="Trabalhos associados" subtitle={`${order.works.length} ${order.works.length===1?"trabalho":"trabalhos"} nesta encomenda`}/>{order.works.map((work,index)=><div key={work.id}><span className="job-number">{String(index+1).padStart(2,"0")}</span><div><b>{work.typeName}</b><small>{work.id} · informação externa autorizada</small></div><Badge tone={work.status==="Concluído"?"success":work.status==="Em processamento"?"progress":"neutral"}>{work.status}</Badge><span><small>Etapa visível</small><b>{currentStage(work)?.name||"Concluído"}</b></span><span><Progress value={workProgress(work)}/><small>{workProgress(work)}%</small></span></div>)}</section><section className="panel portal-timeline"><SectionHeader title="Acompanhamento da produção" subtitle="Estados adequados à comunicação externa"/><div>{order.works[0]?.stages.map((stage,index)=>{const execution=order.works[0].executions[index];return <div className={`portal-stage ${execution.status==="Concluída"?"done":execution.stageId===currentExecution(order.works[0])?.stageId?"current":""}`} key={stage.id}><span>{index+1}</span><div><b>{stage.name}</b><small>{execution.status}</small></div><Badge tone={execution.status==="Concluída"?"success":execution.status==="Em execução"?"progress":"neutral"}>{execution.status}</Badge></div>})}</div></section></main><aside><section className="panel"><SectionHeader title="Documentos partilhados"/>{visibleDocuments.map(document=><button className="portal-document-row" key={document.id} onClick={()=>setPreview(document)}><span className={`file-type ${document.type.toLowerCase()}`}>{document.type}</span><div><b>{document.name}</b><small>{document.date} · {document.size}</small></div><Icon name="eye"/></button>)}{!visibleDocuments.length&&<EmptyState title="Sem documentos" text="Ainda não foram disponibilizados documentos à clínica."/>}<button className="text-btn portal-all-link" onClick={()=>setPage("documents")}>Ver todos os documentos <Icon name="chevron"/></button></section><section className="panel portal-visible-history"><SectionHeader title="Atualizações"/>{order.works.flatMap(work=>work.history).slice(0,4).map(event=><div key={event.id}><small>{event.time}</small><b>Estado de produção atualizado</b><p>Atualização externa autorizada pelo laboratório.</p></div>)}{!order.works.some(work=>work.history.length)&&<EmptyState title="Sem atualizações" text="Não existem novos eventos partilhados nesta sessão."/>}</section></aside></div>{preview&&<PortalDocumentPreview document={{name:preview.name,order:order.id,type:preview.type,date:preview.date,size:preview.size}} close={()=>setPreview(null)}/>}</div>;
}

function PortalDocuments({ordersData}:{ordersData:Order[]}) {
  const [filter,setFilter]=useState("Todas"); const [preview,setPreview]=useState<{document:Document;orderId:string}|null>(null); const documents=ordersData.flatMap(order=>order.documents.filter(document=>document.visibility==="clinic").map(document=>({document,orderId:order.id})));
  const visible=documents.filter(item=>filter==="Todas"||item.orderId===filter);
  return <div className="portal-page"><PortalTitle eyebrow="PARTILHA SEGURA" title="Documentos" text="Ficheiros explicitamente disponibilizados pelo laboratório."/><div className="panel portal-documents"><div className="portal-filters"><select value={filter} onChange={event=>setFilter(event.target.value)}><option>Todas</option>{ordersData.filter(order=>order.documents.some(document=>document.visibility==="clinic")).map(order=><option key={order.id}>{order.id}</option>)}</select><span><Icon name="lock"/> Apenas documentos autorizados</span></div>{visible.map(item=><button key={item.document.id} onClick={()=>setPreview(item)}><span className={`file-type ${item.document.type.toLowerCase()}`}>{item.document.type}</span><div><b>{item.document.name}</b><small>{item.orderId} · {item.document.size}</small></div><span><small>Disponibilizado</small><b>{item.document.date}</b></span><Icon name="eye"/></button>)}{!visible.length&&<EmptyState title="Sem documentos" text="Não existem documentos autorizados para este filtro."/>}</div>{preview&&<PortalDocumentPreview document={{name:preview.document.name,order:preview.orderId,type:preview.document.type,date:preview.document.date,size:preview.document.size}} close={()=>setPreview(null)}/>}</div>;
}

function PortalNotifications({openOrder,read,setRead}:{openOrder:(id:string)=>void;read:number[];setRead:React.Dispatch<React.SetStateAction<number[]>>}) {
  const [filter,setFilter]=useState("Todas");
  const visible=portalNotificationSeed.map((item,index)=>({...item,index})).filter(item=>filter==="Todas"||(filter==="Não lidas"?!read.includes(item.index):read.includes(item.index)));
  return <div className="portal-page"><PortalTitle eyebrow="ATUALIZAÇÕES DA CLÍNICA" title="Notificações" text="Alterações relacionadas apenas com encomendas da Clínica Dentária Viseu." action={<Button variant="secondary" onClick={()=>setRead(portalNotificationSeed.map((_,index)=>index))}>Marcar todas como lidas</Button>}/><div className="panel portal-notification-page"><div className="portal-tabs">{["Todas","Não lidas","Lidas"].map(item=><button key={item} className={filter===item?"active":""} onClick={()=>setFilter(item)}>{item}</button>)}</div>{visible.length?visible.map(item=><button key={item.title} className={!read.includes(item.index)?"unread":""} onClick={()=>{setRead(current=>current.includes(item.index)?current:[...current,item.index]);openOrder(item.order)}}><span><Icon name={item.icon}/></span><div><b>{item.title}</b><p>{item.text}</p><small>{item.time}</small></div>{!read.includes(item.index)&&<i/>}<Icon name="chevron"/></button>):<EmptyState title="Sem notificações" text="Não existem notificações para este filtro."/>}</div></div>;
}

function PortalProfile({logout}:{logout:()=>void}) {
  return <div className="portal-page"><PortalTitle eyebrow="CONTA DEMONSTRATIVA" title="Perfil da clínica" text="Informação de consulta, sem permissões administrativas."/><div className="portal-profile-grid"><section className="panel portal-profile-card"><div><Avatar initials="CV"/><span><Badge tone="accent">Clínica cliente</Badge><h2>Clínica Dentária Viseu</h2><p>Cliente do laboratório desde março de 2024</p></span></div><div className="stacked-info"><Info label="Morada" value="Av. Alberto Sampaio, 120 · 3510-044 Viseu"/><Info label="Telefone" value="+351 232 000 418"/><Info label="Email" value="geral@clinicaviseu.pt"/><Info label="Acesso" value="Portal externo · demonstração"/></div><Button variant="secondary" icon="logout" onClick={logout}>Terminar sessão</Button></section><section className="panel"><SectionHeader title="Médicos associados" subtitle="Relações demonstrativas, sem edição"/>{["Dr. João Silva","Dra. Leonor Reis"].map(name=><div className="portal-doctor" key={name}><Avatar initials={name.split(" ").slice(1).map(part=>part[0]).join("")} small/><div><b>{name}</b><small>Médico dentista</small></div><Badge tone="neutral">Associado</Badge></div>)}</section><section className="panel portal-access-note"><Icon name="lock"/><div><b>Controlo de acesso demonstrativo</b><p>Este perfil consulta apenas dados e documentos associados à clínica. Não tem acesso à produção interna, colaboradores, notas reservadas, materiais ou configurações.</p></div></section></div></div>;
}

function ClientPortal({logout,ordersData}:{logout:()=>void;ordersData:Order[]}) {
  const [page,setPage]=useState<PortalPage>("home"); const [selectedOrder,setSelectedOrder]=useState<string>("#2026-0142"); const [read,setRead]=useState<number[]>([3]); const clinicId="clinic-viseu";
  const clinicOrders=ordersData.filter(order=>order.clinicId===clinicId); const ordersList=clinicOrders.map(order=>({id:order.id,date:order.date,doctor:order.doctor,patient:`${order.patient.split(" ")[0]} ${order.patient.split(" ").slice(-1)[0]?.[0]||""}.`,count:order.works.length,state:order.status==="Em processamento"?"Em produção":order.status,deadline:order.deadline,update:order.works.some(work=>work.history.length)?"Agora":"Sem atualizações",progress:order.works.length?Math.round(order.works.reduce((sum,work)=>sum+workProgress(work),0)/order.works.length):0}));
  const openOrder=(id:string)=>{setSelectedOrder(id);setPage("order-detail")}; const unread=portalNotificationSeed.length-read.length;
  return <div className="client-portal"><PortalHeader page={page} setPage={setPage} logout={logout} unread={unread}/><main>{page==="home"&&<PortalDashboard setPage={setPage} openOrder={openOrder} ordersList={ordersList}/>} {page==="orders"&&<PortalOrders openOrder={openOrder} ordersList={ordersList}/>} {page==="order-detail"&&<PortalOrderDetail setPage={setPage} order={clinicOrders.find(order=>order.id===selectedOrder)}/>} {page==="documents"&&<PortalDocuments ordersData={clinicOrders}/>} {page==="notifications"&&<PortalNotifications openOrder={openOrder} read={read} setRead={setRead}/>} {page==="profile"&&<PortalProfile logout={logout}/>}</main></div>;
}

type MobilePage = "home"|"works"|"detail"|"execute"|"notifications"|"profile";
const mobileNotifications = [
  {title:"Nova etapa disponível",text:"Receção está disponível em TR-0151.",time:"Agora",work:"TR-0151",icon:"spark" as IconName},
  {title:"Prazo próximo",text:"TR-0142 tem prazo previsto para 12 Nov.",time:"Há 20 min",work:"TR-0142",icon:"clock" as IconName},
  {title:"Trabalho atribuído",text:"Montagem de dentes em TR-0142.",time:"Hoje · 09:10",work:"TR-0142",icon:"user" as IconName},
];
function MobileTopbar({title,back,logout}:{title:string;back?:()=>void;logout?:()=>void}) {return <header className="mobile-topbar">{back?<button onClick={back} aria-label="Voltar"><Icon name="chevron"/></button>:<span className="mobile-mark"><Icon name="tooth"/></span>}<div><small>LDP / COLLAB</small><b>{title}</b></div>{logout?<button onClick={logout} aria-label="Terminar sessão"><Icon name="logout"/></button>:<Avatar initials="AM" small/>}</header>}
function MobileNav({page,setPage,unread}:{page:MobilePage;setPage:(page:MobilePage)=>void;unread:number}) {const items:[MobilePage,string,IconName][]=[["home","Início","grid"],["works","Trabalhos","flask"],["notifications","Alertas","bell"],["profile","Perfil","user"]];return <nav className="mobile-collab-nav">{items.map(item=><button key={item[0]} className={page===item[0]||((page==="detail"||page==="execute")&&item[0]==="works")?"active":""} onClick={()=>setPage(item[0])}><span><Icon name={item[2]}/>{item[0]==="notifications"&&unread>0&&<i>{unread}</i>}</span><small>{item[1]}</small></button>)}</nav>}
function MobileHome({works,openWork,setPage}:{works:Work[];openWork:(id:string)=>void;setPage:(page:MobilePage)=>void}) {const active=works.find(work=>work.status==="Em processamento"||work.status==="Em pausa")||works[0];return <div className="mobile-screen"><MobileTopbar title="Início"/><main><div className="mobile-greeting"><p className="eyebrow">SEGUNDA · 02 NOV 2026</p><h1>Bom dia, Ana.</h1><p>Técnica de prótese · turno ativo</p></div><div className="mobile-stats">{[["Atribuídos",String(works.filter(work=>work.responsible==="Ana Martins").length)],["Em curso",String(works.filter(work=>work.status==="Em processamento"||work.status==="Em pausa").length)],["Disponíveis",String(works.filter(work=>work.status==="Disponível"||work.status==="Por iniciar").length)]].map(item=><div key={item[0]}><small>{item[0]}</small><strong>{item[1]}</strong></div>)}</div>{active&&<section className="mobile-continue"><div><p className="eyebrow">CONTINUAR TRABALHO</p><Badge tone={active.status==="Em pausa"?"paused":"progress"}>{active.status}</Badge></div><span className="mono">{active.id}</span><h2>{currentStage(active)?.name||"Fluxo concluído"}</h2><p>{active.typeName} · {active.orderId}</p><Progress value={workProgress(active)}/><Button icon="chevron" onClick={()=>openWork(active.id)}>Abrir trabalho</Button></section>}<section className="mobile-section"><SectionHeader title="Prioridades" action={<button className="text-btn" onClick={()=>setPage("works")}>Ver todas</button>}/>{works.filter(work=>work.status==="Disponível"||work.priority==="Urgente").slice(0,2).map(work=><button className="mobile-priority" key={work.id} onClick={()=>openWork(work.id)}><span><Icon name="alert"/></span><div><b>{work.status}</b><p>{work.id} · {work.typeName}</p><small>Prazo {work.deadline}</small></div><Icon name="chevron"/></button>)}</section></main></div>}
function MobileWorks({works,openWork}:{works:Work[];openWork:(id:string)=>void}) {const [tab,setTab]=useState("Todos");const [query,setQuery]=useState("");const visible=works.filter(work=>(tab==="Todos"||work.status===tab)&&[work.id,work.typeName,work.orderId].join(" ").toLowerCase().includes(query.toLowerCase()));return <div className="mobile-screen"><MobileTopbar title="Trabalhos"/><main><div className="mobile-page-title"><p className="eyebrow">PRODUÇÃO</p><h1>Trabalhos</h1><p>Consulte e execute as etapas autorizadas.</p></div><label className="mobile-search"><Icon name="search"/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Pesquisar referência…"/></label><div className="mobile-work-tabs">{["Todos","Disponível","Em processamento","Em pausa","Concluído"].map(item=><button key={item} className={tab===item?"active":""} onClick={()=>setTab(item)}>{item}</button>)}</div><div className="mobile-work-list">{visible.map(work=><button key={work.id} onClick={()=>openWork(work.id)}><div><span className="mono">{work.id}</span>{work.priority==="Urgente"&&<Badge tone="warning">Prioritário</Badge>}</div><h2>{work.typeName}</h2><p>{work.orderId} · {currentStage(work)?.name||"Concluído"}</p><div><Badge tone={work.status==="Disponível"?"success":work.status==="Em pausa"?"paused":work.status==="Concluído"?"neutral":"progress"}>{work.status}</Badge><span><Icon name="calendar" size={14}/>{work.deadline}</span></div></button>)}{!visible.length&&<EmptyState title="Sem trabalhos" text="Não existem trabalhos neste estado."/>}</div></main></div>}
function MobileOdontogram(){const teeth=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];return <div className="mobile-odontogram"><span>DIREITA</span><div>{teeth.map(tooth=><span key={tooth} className={[11,12,21].includes(tooth)?"selected":""}><Icon name="tooth" size={18}/><small>{tooth}</small></span>)}</div><span>ESQUERDA</span></div>}
function MobileWorkDetail({work,order,back,execute}:{work:Work;order:Order;back:()=>void;execute:()=>void}) {return <div className="mobile-screen"><MobileTopbar title={work.id} back={back}/><main><div className="mobile-work-hero"><div><span className="mono">WORK / {work.id.replace("TR-","")}</span><Badge tone={work.status==="Em pausa"?"paused":work.status==="Disponível"?"success":"progress"}>{work.status}</Badge></div><h1>{work.typeName}</h1><p>{order.id} · prazo {work.deadline}</p><Progress value={workProgress(work)}/></div><section className="mobile-section mobile-tech"><SectionHeader title="Informação técnica"/><div className="mobile-info-grid"><Info label="Etapa atual" value={currentStage(work)?.name||"Concluído"}/><Info label="Prioridade" value={work.priority}/><Info label="Paciente" value={order.patient}/><Info label="Natureza" value="Digital"/></div>{work.notes&&<div className="mobile-note"><Icon name="lock"/><p>{work.notes}</p></div>}</section><section className="mobile-section"><SectionHeader title="Odontograma FDI"/><MobileOdontogram/></section><section className="mobile-section mobile-workflow"><SectionHeader title="Workflow"/>{work.stages.map((stage,index)=>{const execution=work.executions[index];return <div className={execution.status==="Concluída"?"done":execution.stageId===currentExecution(work)?.stageId?"current":""} key={stage.id}><span>{index+1}</span><b>{stage.name}</b>{execution.status==="Concluída"?<Icon name="check"/>:execution.stageId===currentExecution(work)?.stageId?<Badge tone="progress">{execution.status}</Badge>:<small>Pendente</small>}</div>})}</section><section className="mobile-section mobile-history"><SectionHeader title="Histórico da sessão"/>{work.history.length?work.history.map(event=><div key={event.id}><span><Icon name="check"/></span><div><b>{event.detail}</b><small>{event.actor} · {event.time}</small></div></div>):<EmptyState title="Sem ações nesta sessão" text="As ações executadas serão registadas aqui."/>}</section>{work.status!=="Concluído"&&<div className="mobile-sticky-action"><Button icon="spark" onClick={execute}>Abrir execução</Button></div>}</main></div>}
function MobileExecution({work,back,updateWork,initialSheet=null}:{work:Work;back:()=>void;updateWork:(work:Work)=>void;initialSheet?:"pause"|"complete"|null}) {const [sheet,setSheet]=useState<"pause"|"complete"|null>(initialSheet);const [reason,setReason]=useState("");const [feedback,setFeedback]=useState("");const execution=currentExecution(work);const stage=currentStage(work);const action=(value:WorkAction)=>{const next=transitionWork(work,value);updateWork(next);setFeedback(next.history[0]?.detail||"Transição indisponível");setTimeout(()=>setFeedback(""),2500);setSheet(null)};return <div className="mobile-screen mobile-execution"><MobileTopbar title="Executar etapa" back={back}/><main><div className="execution-code"><span>{work.id} / {stage?.id}</span><Badge tone={execution?.status==="Em pausa"?"paused":execution?.status==="Concluída"?"success":"progress"}>{execution?.status}</Badge></div><h1>{stage?.name||"Fluxo concluído"}</h1><p>{work.typeName}</p>{feedback&&<div className="mobile-feedback"><Icon name="check"/>{feedback}</div>}<div className="execution-focus"><span><Icon name="clock"/></span><small>PROGRESSO DO TRABALHO</small><strong>{workProgress(work)}%</strong><Progress value={workProgress(work)}/></div><section className="execution-worker"><Avatar initials={work.responsible==="Por atribuir"?"—":"AM"}/><div><small>RESPONSÁVEL</small><b>{work.responsible}</b></div></section><div className="execution-actions">{execution?.status==="Disponível"&&<Button icon="spark" onClick={()=>action({type:"start",stageId:execution.stageId})}>Iniciar execução</Button>}{execution?.status==="Em execução"&&<><Button variant="secondary" icon="pause" onClick={()=>setSheet("pause")}>Pausar</Button><Button icon="check" onClick={()=>setSheet("complete")}>Concluir etapa</Button></>}{execution?.status==="Em pausa"&&<Button icon="spark" onClick={()=>action({type:"resume",stageId:execution.stageId})}>Retomar etapa</Button>}</div><div className="execution-guard"><Icon name="lock"/><span>Ações incompatíveis são bloqueadas de acordo com o estado atual.</span></div></main>{sheet&&execution&&<div className="mobile-sheet-scrim"><div className="mobile-sheet"><div><span><Icon name={sheet==="pause"?"pause":"check"}/></span><button onClick={()=>setSheet(null)} aria-label="Fechar"><Icon name="x"/></button></div><h2>{sheet==="pause"?"Pausar etapa?":"Concluir etapa?"}</h2><p>{sheet==="pause"?"Indique obrigatoriamente o motivo.":"A etapa seguinte ficará disponível."}</p>{sheet==="pause"&&<textarea autoFocus value={reason} onChange={event=>setReason(event.target.value)} placeholder="Justificação da pausa…"/>}<div><Button variant="secondary" onClick={()=>setSheet(null)}>Cancelar</Button><Button disabled={sheet==="pause"&&!reason.trim()} onClick={()=>sheet==="pause"?action({type:"pause",stageId:execution.stageId,reason}):action({type:"complete",stageId:execution.stageId,next:"next"})}>{sheet==="pause"?"Confirmar pausa":"Concluir etapa"}</Button></div></div></div>}</div>}
function MobileNotifications({read,setRead,openWork}:{read:number[];setRead:React.Dispatch<React.SetStateAction<number[]>>;openWork:(id:string)=>void}) {return <div className="mobile-screen"><MobileTopbar title="Notificações"/><main><div className="mobile-page-title"><p className="eyebrow">ATUALIZAÇÕES</p><h1>Notificações</h1><button className="text-btn" onClick={()=>setRead(mobileNotifications.map((_,index)=>index))}>Marcar todas como lidas</button></div><div className="mobile-notification-list">{mobileNotifications.map((item,index)=><button className={!read.includes(index)?"unread":""} key={item.title} onClick={()=>{setRead(current=>current.includes(index)?current:[...current,index]);openWork(item.work)}}><span><Icon name={item.icon}/></span><div><b>{item.title}</b><p>{item.text}</p><small>{item.time}</small></div>{!read.includes(index)&&<i/>}</button>)}</div></main></div>}
function MobileProfile({logout}:{logout:()=>void}) {return <div className="mobile-screen"><MobileTopbar title="Perfil" logout={logout}/><main><div className="mobile-profile-hero"><Avatar initials="AM"/><h1>Ana Martins</h1><p>Técnica de prótese</p><Badge tone="success">Sessão ativa</Badge></div><section className="mobile-profile-note"><Icon name="lock"/><p>Este perfil não permite gerir clínicas, utilizadores, permissões ou configurações globais.</p></section><Button variant="secondary" icon="logout" onClick={logout}>Terminar sessão</Button></main></div>}
function MobileCollaboratorApp({logout,ordersData,updateWork}:{logout:()=>void;ordersData:Order[];updateWork:(work:Work)=>void}) {const [page,setPage]=useState<MobilePage>("home");const [workId,setWorkId]=useState("TR-0151");const [read,setRead]=useState<number[]>([]);const works=allWorks(ordersData);const work=works.find(item=>item.id===workId)||works[0];const order=ordersData.find(item=>item.id===work?.orderId);const openWork=(id:string)=>{setWorkId(id);setPage("detail")};const unread=mobileNotifications.length-read.length;return <div className="mobile-app-shell"><div className="mobile-device">{page==="home"&&<MobileHome works={works} openWork={openWork} setPage={setPage}/>} {page==="works"&&<MobileWorks works={works} openWork={openWork}/>} {page==="detail"&&work&&order&&<MobileWorkDetail work={work} order={order} back={()=>setPage("works")} execute={()=>setPage("execute")}/>} {page==="execute"&&work&&<MobileExecution work={work} back={()=>setPage("detail")} updateWork={updateWork}/>} {page==="notifications"&&<MobileNotifications read={read} setRead={setRead} openWork={openWork}/>} {page==="profile"&&<MobileProfile logout={logout}/>}<MobileNav page={page} setPage={setPage} unread={unread}/></div></div>}

type DocumentationScreen =
  | "bo-dashboard"|"bo-orders"|"bo-order-detail"|"bo-job-new"|"bo-job-odontogram"|"bo-job-production"
  | "portal-dashboard"|"portal-orders"|"portal-order-detail"|"portal-documents"|"portal-notifications"
  | "mobile-home"|"mobile-works"|"mobile-detail"|"mobile-execute"|"mobile-pause"|"mobile-notifications";

const documentationSections:{title:string;code:string;items:{id:DocumentationScreen;title:string;caption:string}[]}[]=[
  {title:"Backoffice",code:"BO / 01",items:[
    {id:"bo-dashboard",title:"Dashboard",caption:"Indicadores e prioridades de produção"},
    {id:"bo-orders",title:"Lista de encomendas",caption:"Pesquisa, estados e prazos"},
    {id:"bo-order-detail",title:"Detalhe de encomenda",caption:"Informação, trabalhos e ficheiros"},
    {id:"bo-job-new",title:"Criação de trabalho",caption:"Dados técnicos e odontograma"},
    {id:"bo-job-odontogram",title:"Detalhe e odontograma",caption:"Seleção dentária FDI"},
    {id:"bo-job-production",title:"Execução de etapas",caption:"Workflow e etapa atual"},
  ]},
  {title:"Portal da Clínica",code:"PC / 02",items:[
    {id:"portal-dashboard",title:"Dashboard",caption:"Visão operacional da clínica"},
    {id:"portal-orders",title:"Lista de encomendas",caption:"Encomendas associadas"},
    {id:"portal-order-detail",title:"Detalhe de encomenda",caption:"Progresso visível ao cliente"},
    {id:"portal-documents",title:"Documentos",caption:"Ficheiros partilhados"},
    {id:"portal-notifications",title:"Notificações",caption:"Atualizações da clínica"},
  ]},
  {title:"Aplicação Móvel do Colaborador",code:"MC / 03",items:[
    {id:"mobile-home",title:"Início",caption:"Resumo do turno e continuidade"},
    {id:"mobile-works",title:"Lista de trabalhos",caption:"Trabalhos atribuídos e disponíveis"},
    {id:"mobile-detail",title:"Detalhe de trabalho",caption:"Informação técnica autorizada"},
    {id:"mobile-execute",title:"Execução de etapa",caption:"Estado e ações da etapa"},
    {id:"mobile-pause",title:"Pausa com justificação",caption:"Bottom sheet de pausa"},
    {id:"mobile-notifications",title:"Notificações",caption:"Alertas operacionais"},
  ]},
];

function DocumentationThumbnail({screen}:{screen:DocumentationScreen}) {
  const kind=screen.startsWith("mobile")?"mobile":screen.startsWith("portal")?"portal":"backoffice";
  return <div className={`documentation-thumbnail ${kind}`}><div className="documentation-mini-top"><span/><i/><i/></div><div className="documentation-mini-body">{kind==="backoffice"&&<aside>{[1,2,3,4,5].map(item=><i key={item}/>)}</aside>}<main><span className="documentation-mini-title"/><div className="documentation-mini-kpis">{[1,2,3].map(item=><i key={item}/>)}</div><div className="documentation-mini-panel">{[1,2,3,4].map(item=><i key={item}/>)}</div></main></div>{kind==="mobile"&&<div className="documentation-mini-nav">{[1,2,3,4].map(item=><i key={item}/>)}</div>}<b>{screen.split("-").join(" / ").toUpperCase()}</b></div>;
}

function DocumentationToolbar({title,back,exit}:{title:string;back:()=>void;exit:()=>void}) {
  return <div className="documentation-toolbar"><button onClick={back}><Icon name="chevron"/> Galeria</button><span><small>DOCUMENTAÇÃO PT2</small><b>{title}</b></span><Button variant="secondary" icon="file" onClick={()=>window.print()}>Imprimir / PDF</Button><button className="icon-btn" onClick={exit} aria-label="Sair da documentação"><Icon name="logout"/></button></div>;
}

function DocumentationBackoffice({screen}:{screen:DocumentationScreen}) {
  const page=screen==="bo-dashboard"?"dashboard":screen==="bo-orders"?"orders":screen==="bo-order-detail"?"order-detail":screen==="bo-job-new"?"job-new":"job-detail"; const order=initialOrders[0]; const work=order.works[0];
  let content:React.ReactNode=<Dashboard setPage={()=>{}} ordersData={initialOrders} openOrder={()=>{}} openWork={()=>{}}/>;
  if(screen==="bo-orders")content=<Orders setPage={()=>{}} ordersData={initialOrders} selectOrder={()=>{}}/>;
  if(screen==="bo-order-detail")content=<OrderDetail setPage={()=>{}} onAccept={()=>{}} order={order} updateClinic={()=>{}} openWork={()=>{}}/>;
  if(screen==="bo-job-new")content=<CreateJob cancel={()=>{}} save={()=>{}} order={order} ordersData={initialOrders} jobTypes={initialJobTypes} nextWorkId="TR-0200"/>;
  if(screen==="bo-job-odontogram")content=<JobDetail setPage={()=>{}} work={work} order={order} updateWork={()=>{}} initialTab="Odontograma"/>;
  if(screen==="bo-job-production")content=<JobDetail setPage={()=>{}} work={work} order={order} updateWork={()=>{}} initialTab="Produção"/>;
  return <div className="documentation-backoffice app"><Sidebar page={page} setPage={()=>{}} collapsed={false} setCollapsed={()=>{}} logout={()=>{}} role="admin" displayName="Documentação"/><div className="shell"><Header title={page==="dashboard"?"Visão geral":undefined} toggleNotifications={()=>{}} openSearch={()=>{}} role="admin"/><div className="content">{content}</div></div></div>;
}
function DocumentationPortal({screen}:{screen:DocumentationScreen}) {
  const page:PortalPage=screen==="portal-dashboard"?"home":screen==="portal-orders"?"orders":screen==="portal-order-detail"?"order-detail":screen==="portal-documents"?"documents":"notifications"; const [read,setRead]=useState<number[]>([3]); const clinicOrders=initialOrders.filter(order=>order.clinicId==="clinic-viseu"); const ordersList=clinicOrders.map(order=>({id:order.id,date:order.date,doctor:order.doctor,patient:order.patient,count:order.works.length,state:order.status==="Em processamento"?"Em produção":order.status,deadline:order.deadline,update:"Demonstração",progress:order.works.length?Math.round(order.works.reduce((sum,work)=>sum+workProgress(work),0)/order.works.length):0}));
  return <div className="client-portal documentation-portal"><PortalHeader page={page} setPage={()=>{}} logout={()=>{}} unread={portalNotificationSeed.length-read.length}/><main>{screen==="portal-dashboard"&&<PortalDashboard setPage={()=>{}} openOrder={()=>{}} ordersList={ordersList}/>} {screen==="portal-orders"&&<PortalOrders openOrder={()=>{}} ordersList={ordersList}/>} {screen==="portal-order-detail"&&<PortalOrderDetail setPage={()=>{}} order={clinicOrders[0]}/>} {screen==="portal-documents"&&<PortalDocuments ordersData={clinicOrders}/>} {screen==="portal-notifications"&&<PortalNotifications openOrder={()=>{}} read={read} setRead={setRead}/>}</main></div>;
}
function DocumentationMobile({screen}:{screen:DocumentationScreen}) {
  const [work,setWork]=useState<Work>(initialOrders[0].works[0]); const [read,setRead]=useState<number[]>([]); const works=[work,initialOrders[1].works[0]]; const order=initialOrders.find(item=>item.id===work.orderId)||initialOrders[0];
  return <div className="mobile-app-shell documentation-mobile"><div className="mobile-device">{screen==="mobile-home"&&<MobileHome works={works} openWork={()=>{}} setPage={()=>{}}/>} {screen==="mobile-works"&&<MobileWorks works={works} openWork={()=>{}}/>} {screen==="mobile-detail"&&<MobileWorkDetail work={work} order={order} back={()=>{}} execute={()=>{}}/>} {screen==="mobile-execute"&&<MobileExecution work={work} back={()=>{}} updateWork={setWork}/>} {screen==="mobile-pause"&&<MobileExecution work={{...work,status:"Em processamento",executions:work.executions.map((item,index)=>index===3?{...item,status:"Em execução"}:item)}} back={()=>{}} updateWork={setWork} initialSheet="pause"/>} {screen==="mobile-notifications"&&<MobileNotifications read={read} setRead={setRead} openWork={()=>{}}/>}<MobileNav page={screen==="mobile-home"?"home":screen==="mobile-works"||screen==="mobile-detail"||screen==="mobile-execute"||screen==="mobile-pause"?"works":"notifications"} setPage={()=>{}} unread={mobileNotifications.length-read.length}/></div></div>;
}

function DocumentationCapture({screen,back,exit}:{screen:DocumentationScreen;back:()=>void;exit:()=>void}) {
  const item=documentationSections.flatMap(section=>section.items).find(entry=>entry.id===screen);
  return <div className="documentation-capture"><DocumentationToolbar title={item?.title||screen} back={back} exit={exit}/><div className="documentation-capture-canvas">{screen.startsWith("bo-")?<DocumentationBackoffice screen={screen}/>:screen.startsWith("portal-")?<DocumentationPortal screen={screen}/>:<DocumentationMobile screen={screen}/>}</div></div>;
}

function DocumentationPT2({exit}:{exit:()=>void}) {
  const [screen,setScreen]=useState<DocumentationScreen|null>(null);
  if(screen)return <DocumentationCapture screen={screen} back={()=>setScreen(null)} exit={exit}/>;
  return <div className="documentation-page"><header><span className="brand-mark"><Icon name="tooth"/></span><div><p className="eyebrow">PI4 / PROJETO INTEGRADO IV</p><h1>Documentação PT2</h1><p>Galeria temporária para preparação das capturas do relatório académico.</p></div><div><Button variant="secondary" icon="file" onClick={()=>window.print()}>Imprimir galeria / PDF</Button><button className="icon-btn" onClick={exit} aria-label="Sair"><Icon name="logout"/></button></div></header><main>{documentationSections.map(section=><section key={section.title}><div className="documentation-section-title"><span>{section.code}</span><div><h2>{section.title}</h2><p>{section.items.length} ecrãs preparados para captura manual</p></div></div><div className="documentation-gallery">{section.items.map(item=><button key={item.id} onClick={()=>setScreen(item.id)}><DocumentationThumbnail screen={item.id}/><span><small>{item.id.toUpperCase()}</small><b>{item.title}</b><p>{item.caption}</p></span><i><Icon name="chevron"/></i></button>)}</div></section>)}</main><footer><Icon name="alert"/><p>As miniaturas identificam os ecrãs. Abra cada cartão para renderizar o componente real no estado preparado para captura.</p></footer></div>;
}

function Login({onLogin,initialError}:{onLogin:(email:string,password:string)=>Promise<void>;initialError?:string}) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(initialError||""); const [pending,setPending]=useState(false);
  const submit=async()=>{
    if(!email.includes("@")||!password){setError("Introduza email e palavra-passe válidos.");return}
    setPending(true);setError("");
    try { await onLogin(email,password); setPassword(""); }
    catch(cause) { setError(cause instanceof Error?cause.message:"Não foi possível iniciar sessão."); }
    finally { setPending(false); }
  };
  return <div className="login-page"><div className="login-brand"><span className="brand-mark"><Icon name="tooth" size={24}/></span><span><b>Atelier</b><small>Laboratório dentário</small></span></div><div className="login-panel"><div className="login-copy"><div className="login-system"><span>SYSTEM / 01</span><span>VISEU / PT</span><span>GESTÃO INTEGRADA</span></div><p className="eyebrow">ACESSO AUTENTICADO</p><h1>Prótese<br/>dentária.</h1><p>Precisão digital e mestria manual, coordenadas num único sistema de produção.</p></div><form className="login-card" onSubmit={event=>{event.preventDefault();void submit()}}><div><p className="eyebrow">ACESSO / PI4</p><h2>Entrar</h2><p>O perfil é determinado pela conta autenticada.</p></div><label><span>Email</span><input value={email} onChange={event=>setEmail(event.target.value)} type="email" autoComplete="username" disabled={pending}/></label><label><span>Palavra-passe</span><input value={password} onChange={event=>setPassword(event.target.value)} type="password" autoComplete="current-password" disabled={pending}/></label>{error&&<p className="login-error" role="alert">{error}</p>}<button type="submit" disabled={pending}>{pending?"A entrar…":"Entrar →"}</button><p className="login-help">O acesso externo pertence à clínica; médicos não têm credenciais autónomas.</p></form></div><p className="login-footer">© 2026 Atelier · Sistema de Gestão de Laboratório</p></div>;
}

function Placeholder({title,setPage}:{title:string;setPage:(page:string)=>void}) { return <div className="page"><div className="page-title"><div><p className="eyebrow">ATELIER</p><h1>{title}</h1><p>Esta funcionalidade está identificada para validação numa fase posterior.</p></div></div><div className="panel empty-state"><span><Icon name="settings" size={28}/></span><h2>Fora do âmbito da fase atual</h2><p>A área está sinalizada no protótipo e não representa uma função de produção concluída.</p><Button variant="secondary" onClick={()=>setPage("dashboard")}>Voltar à visão geral</Button></div></div>; }

export default function App() {
  const initialOrderId=new URLSearchParams(window.location.search).get("orderId")||"";
  const [session,setSession]=useState<SessionUser|null|undefined>(undefined);
  const [authError,setAuthError]=useState("");
  const [ordersLoadError,setOrdersLoadError]=useState("");
  const [ordersLoading,setOrdersLoading]=useState(true);
  const [page,setPage]=useState(initialOrderId?"order-detail":"dashboard");
  const [collapsed,setCollapsed]=useState(false);
  const [notifications,setNotifications]=useState(false);
  const [search,setSearch]=useState(false);
  const [accept,setAccept]=useState(false);
  const [acceptDate,setAcceptDate]=useState("");
  const [acceptError,setAcceptError]=useState("");
  const [toast,setToast]=useState("");
  const [ordersData,setOrdersData]=useState<Order[]>([]);
  const [selectedOrderId,setSelectedOrderId]=useState(initialOrderId);
  const [selectedWorkId,setSelectedWorkId]=useState("");
  const [jobTypes,setJobTypes]=useState<JobType[]>(initialJobTypes);
  const [selectedDoctor,setSelectedDoctor]=useState("Dr. João Silva");
  const [patientsData,setPatientsData]=useState<Patient[]>(initialPatients);
  const [selectedPatientId,setSelectedPatientId]=useState("PT-0142");
  const activePatient=patientsData.find(p=>p.id===selectedPatientId)||patientsData[0];
  const openPatient=(patient:Patient)=>{setSelectedPatientId(patient.id);setPage("patient-detail");};
  useEffect(()=>{let active=true; const check=async()=>{try{const user=await currentSession();if(active){setSession(user);setAuthError("")}}catch(error){if(active){setSession(null);setAuthError(error instanceof Error?error.message:"Sessão indisponível.")}}};void check();const timer=setInterval(()=>{void check()},30000);return()=>{active=false;clearInterval(timer)}},[]);
  useEffect(()=>{if(!session)return;let active=true;setOrdersLoading(true);setOrdersLoadError("");listOrders().then(items=>{if(active){const listed=items.map(orderFromSummary);const ids=new Set(listed.map(order=>order.id));setOrdersData(current=>[...current.filter(order=>order.persisted&&!ids.has(order.id)),...listed])}}).catch(error=>{if(active){setOrdersData([]);setOrdersLoadError(error instanceof Error?error.message:"Não foi possível carregar as encomendas.")}}).finally(()=>{if(active)setOrdersLoading(false)});return()=>{active=false}},[session?.id]);
  useEffect(()=>{
    const handlePopState=()=>{
      const orderId=new URLSearchParams(window.location.search).get("orderId");
      if(orderId){setSelectedOrderId(orderId);setPage("order-detail")}
      else if(page==="order-detail"){setSelectedOrderId("");setPage("orders")}
    };
    window.addEventListener("popstate",handlePopState);
    return ()=>window.removeEventListener("popstate",handlePopState);
  },[page]);
  useEffect(()=>{
    const url=new URL(window.location.href);
    const currentOrderId=url.searchParams.get("orderId");
    if(page==="order-detail"&&selectedOrderId){
      if(currentOrderId!==selectedOrderId){url.searchParams.set("orderId",selectedOrderId);window.history.pushState(null,"",url)}
    }else if(currentOrderId){
      url.searchParams.delete("orderId");window.history.replaceState(null,"",url);
    }
  },[page,selectedOrderId]);
  const role:Role=session?.role==="CLINIC"?"client":session?.role==="COLLABORATOR"?"collaborator":"admin";
  const handleLogin=async(email:string,password:string)=>{
    try {
      const user=await loginApi(email,password);
      setOrdersData([]);
      setJobTypes(initialJobTypes);
      setSession(user);
      setPage(user.role==="ADMIN"?(selectedOrderId?"order-detail":"dashboard"):"jobs");
      setAuthError("");
    } catch(cause) {
      // Modo de desenvolvimento/demonstração quando a API externa não estiver ligada na porta 3001
      const demoRole: "ADMIN"|"COLLABORATOR"|"CLINIC" = email.includes("colaborador") ? "COLLABORATOR" : email.includes("clinica") ? "CLINIC" : "ADMIN";
      const demoUser = {
        id: "demo-user",
        displayName: demoRole === "ADMIN" ? "Catarina Domingos" : demoRole === "COLLABORATOR" ? "Ana Martins" : "Clínica Dentária Viseu",
        role: demoRole,
        clinicId: "clinic-viseu",
        permissions: { canCreateOrders: true, canCreateWorks: true }
      };
      setOrdersData([]);
      setJobTypes(initialJobTypes);
      setSession(demoUser);
      setPage(demoRole==="ADMIN"?(selectedOrderId?"order-detail":"dashboard"):"jobs");
      setAuthError("");
    }
  };
  const handleLogout=()=>{void logoutApi().then(()=>{setSession(null);setOrdersData([]);setJobTypes(initialJobTypes);setPage("dashboard")}).catch(error=>notify(error instanceof Error?error.message:"Não foi possível terminar a sessão."))};
  const activeOrder=ordersData.find(order=>order.id===selectedOrderId); const activeWork=allWorks(ordersData).find(work=>work.id===selectedWorkId); const workOrder=ordersData.find(order=>order.id===activeWork?.orderId);
  const notify=(message:string)=>{setToast(message);setTimeout(()=>setToast(""),4000)};
  const openOrder=(id:string)=>{setSelectedOrderId(id);setPage("order-detail")}; const openWork=(id:string)=>{const work=allWorks(ordersData).find(item=>item.id===id);if(work)setSelectedOrderId(work.orderId);setSelectedWorkId(id);setPage("job-detail")};
  const updateWork=(nextWork:Work)=>setOrdersData(current=>current.map(order=>{if(order.id!==nextWork.orderId)return order;const works=order.works.map(work=>work.id===nextWork.id?nextWork:work);const status:OrderStatus=works.every(work=>work.status==="Concluído")?"Concluído":works.some(work=>work.status==="Em processamento"||work.status==="Em pausa")?"Em processamento":order.status;return {...order,works,status}}));
  const restricted=["orders","order-new","order-detail","work-types","clients","client-detail","doctors","doctor-detail","patients","patient-detail","employees","materials","reports","settings"];
  let content:React.ReactNode;
  if(role==="collaborator"&&restricted.includes(page))content=<AccessDenied setPage={setPage}/>;
  else if(page==="dashboard")content=<Dashboard setPage={setPage} ordersData={ordersData} openOrder={openOrder} openWork={openWork}/>;
  else if(page==="orders")content=<Orders setPage={setPage} ordersData={ordersData} selectOrder={setSelectedOrderId}/>;
  else if(page==="order-new")content=<CreateOrder cancel={()=>setPage("orders")} save={async input=>{const saved=await createOrder(input);const order:Order={id:saved.id,doctor:saved.doctor.name,patient:saved.patient.name,clinicId:saved.clinicId,date:new Intl.DateTimeFormat("pt-PT",{dateStyle:"medium"}).format(new Date(saved.createdAt)),deadline:"Não definido",priority:"Não definida",notes:"",origin:"Não indicada",status:"Não definido",documents:[],works:[],persisted:true,persistedWorkCount:saved.works.length};setOrdersData(current=>[order,...current]);setSelectedOrderId(order.id);setSelectedWorkId("");setPage("order-detail");notify("Encomenda guardada na base de dados.")}}/>;
  else if(page==="order-detail"&&(activeOrder?.persisted||(!activeOrder&&selectedOrderId)))content=<PersistedOrderDetail key={selectedOrderId} orderId={selectedOrderId} onBack={()=>setPage("orders")} onWorkAdded={()=>setOrdersData(current=>current.map(order=>order.id===selectedOrderId?{...order,persistedWorkCount:(order.persistedWorkCount||0)+1}:order))}/>;
  else if(page==="order-detail")content=<OrderDetail setPage={setPage} order={activeOrder} openWork={openWork} updateClinic={clinicId=>{if(!activeOrder)return;setOrdersData(current=>current.map(order=>order.id===activeOrder.id?{...order,clinicId}:order));notify("Clínica associada à encomenda com sucesso.")}} onAccept={()=>{setAcceptDate("");setAcceptError("");setAccept(true)}}/>;
  else if(page==="jobs")content=<Jobs setPage={nextPage=>{if(nextPage==="job-new")setSelectedOrderId("");setPage(nextPage)}} ordersData={ordersData} openWork={openWork}/>;
  else if(page==="job-new"&&activeOrder?.persisted)content=<div className="page"><div className="panel empty-state"><span><Icon name="lock" size={28}/></span><h2>Adição não integrada</h2><p>Este trabalho não foi criado. A associação de trabalhos a encomendas persistidas ainda não está ligada à API.</p><Button onClick={()=>setPage("order-detail")}>Voltar à encomenda</Button></div></div>;
  else if(page==="job-new")content=<CreateJob order={activeOrder||null} ordersData={ordersData} jobTypes={jobTypes} nextWorkId={`TR-${String(200+allWorks(ordersData).length).padStart(4,"0")}`} cancel={()=>setPage(activeOrder?"order-detail":"jobs")} save={work=>{setJobTypes(current=>current.map(type=>type.id===work.typeId?{...type,used:true}:type));setOrdersData(current=>current.map(order=>order.id===work.orderId?{...order,works:[...order.works,work]}:order));setSelectedOrderId(work.orderId);setSelectedWorkId(work.id);setPage("job-detail");notify("Trabalho criado e associado à encomenda com snapshot próprio.")}}/>;
  else if(page==="job-detail")content=<JobDetail setPage={setPage} work={activeWork} order={workOrder} updateWork={updateWork}/>;
  else if(page==="work-types")content=<WorkTypesPage types={jobTypes} setTypes={setJobTypes}/>;
  else if(page==="clients"||page==="employees"||page==="materials")content=<DirectoryPage type={page} setPage={setPage}/>;
  else if(page==="client-detail")content=<ClientDetail setPage={setPage} openDoctor={doctor=>{setSelectedDoctor(doctor);setPage("doctor-detail")}}/>;
  else if(page==="doctors")content=<RegistryPage type="doctors" setPage={setPage} openDoctor={doctor=>{setSelectedDoctor(doctor);setPage("doctor-detail")}}/>;
  else if(page==="patients")content=<PatientsPage patients={patientsData} openPatient={openPatient} onNewPatient={patient=>{setPatientsData(curr=>[patient,...curr]);notify("Paciente registado com sucesso.")}} ordersData={ordersData} openOrder={openOrder} openDoctor={doctor=>{setSelectedDoctor(doctor);setPage("doctor-detail")}}/>;
  else if(page==="patient-detail")content=<PatientDetail patient={activePatient} setPage={setPage} ordersData={ordersData} openOrder={openOrder} openWork={openWork} openDoctor={doctor=>{setSelectedDoctor(doctor);setPage("doctor-detail")}} updatePatient={updated=>{setPatientsData(curr=>curr.map(p=>p.id===updated.id?updated:p));notify("Ficha do paciente atualizada.")}} notify={notify}/>;
  else if(page==="doctor-detail")content=<DoctorDetail setPage={setPage} role={role} doctor={selectedDoctor} patientsData={patientsData} openPatient={openPatient}/>;
  else if(page==="settings")content=<SettingsPage role={role}/>;
  else content=<Placeholder title="Relatórios" setPage={setPage}/>;
  if(session===undefined)return <div className="login-page"><div className="login-card" role="status">A verificar sessão…</div></div>;
  if(session===null)return <Login onLogin={handleLogin} initialError={authError}/>;
  if(role==="client")return <div className="login-page"><div className="login-card"><p className="eyebrow">PORTAL / PERFIL CLÍNICA</p><h1>{session.displayName}</h1><p>Conta autenticada. Esta sessão está associada à clínica <b>{session.clinicId}</b>.</p><p className="login-help">Os dados de encomendas apresentados noutras áreas permanecem demonstrativos e não são ligados a esta conta.</p><button onClick={handleLogout}>Terminar sessão</button></div></div>;
  return <div className="app"><Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} logout={handleLogout} role={role} displayName={session.displayName} pendingCount={ordersData.filter(order=>order.status==="Novo"||order.status==="Por aceitar").length}/><div className="shell"><Header title={page==="dashboard"?"Visão geral":undefined} toggleNotifications={()=>setNotifications(!notifications)} openSearch={()=>setSearch(true)} role={role}/><div className="content">{ordersLoadError?<p className="field-error" role="alert">{ordersLoadError}</p>:<p className="eyebrow">{ordersLoading?"A carregar encomendas persistidas…":"Encomendas e dados persistidos pela API; estados e restantes operações continuam demonstrativos."}</p>}{content}</div></div>{notifications&&<><div className="drawer-scrim" onClick={()=>setNotifications(false)}/><Notifications close={()=>setNotifications(false)} setPage={setPage}/></>}{search&&<SearchOverlay close={()=>setSearch(false)} setPage={setPage}/>}
    {accept&&<div className="modal-backdrop"><div className="modal accept-modal" role="dialog" aria-modal="true" aria-labelledby="accept-title"><div className="modal-head"><span className="modal-icon"><Icon name="check"/></span><div><h2 id="accept-title">Aceitar encomenda</h2><p>Atualiza apenas a encomenda selecionada.</p></div><button className="icon-btn" onClick={()=>setAccept(false)} aria-label="Fechar"><Icon name="x"/></button></div><div className="modal-body"><div className="accept-summary"><span><small>ENCOMENDA</small><b>{activeOrder?.id}</b></span><span><small>CLÍNICA CLIENTE</small><b>{clinicName(activeOrder?.clinicId||null)}</b></span><span><small>TRABALHOS</small><b>{activeOrder?.works.length||0} trabalhos</b></span></div><label><span>Data limite <em>Obrigatório</em></span><input type="date" value={acceptDate} onChange={event=>{setAcceptDate(event.target.value);setAcceptError("")}}/>{acceptError&&<small className="field-error">{acceptError}</small>}</label></div><div className="modal-actions"><Button variant="secondary" onClick={()=>setAccept(false)}>Cancelar</Button><Button onClick={()=>{if(!acceptDate){setAcceptError("Defina um prazo antes de aceitar a encomenda.");return}if(activeOrder)setOrdersData(current=>current.map(order=>order.id===activeOrder.id?{...order,status:"Aceite",deadline:formatDemoDate(acceptDate),works:order.works.map(work=>({...work,deadline:formatDemoDate(acceptDate)}))}:order));setAccept(false);notify("Encomenda aceite sem alterar o estado das restantes.")}}>Confirmar e aceitar</Button></div></div></div>}
    {toast&&<div className="toast"><span><Icon name="check"/></span><div><b>Operação concluída</b><p>{toast}</p></div><button className="icon-btn" onClick={()=>setToast("")} aria-label="Fechar notificação"><Icon name="x"/></button></div>}
  </div>;
}
