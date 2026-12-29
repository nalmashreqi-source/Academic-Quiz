from pathlib import Path
import subprocess, textwrap, json
from html import escape
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Rectangle
from matplotlib.lines import Line2D

ROOT = Path(__file__).parent
BG='#F7FBFE'; NAVY='#0E2247'; TEAL='#07738F'; LIGHT='#E8F5F6'; GOLD='#FFF0C9'; ERR='#FDEBEC'
base = f'''graph [bgcolor="{BG}",fontname="DejaVu Sans",fontsize=23,pad=0.35,nodesep=0.50,ranksep=0.75,labelloc=t,fontcolor="{NAVY}",dpi=170];
node [fontname="DejaVu Sans",fontsize=12,style="rounded,filled",shape=box,fillcolor="white",color="{TEAL}",fontcolor="{NAVY}",margin="0.18,0.12"];
edge [fontname="DejaVu Sans",fontsize=10,color="{TEAL}",fontcolor="{NAVY}",arrowsize=0.7];'''
def dot(name,title,body,kind='digraph'):
    s=f'{kind} G {{\n{base}\nlabel="{title}";\n{body}\n}}\n'
    p=ROOT/(name+'.dot'); p.write_text(s)
    for ext in ('png','svg'):
        subprocess.run(['dot', '-T'+ext,str(p),'-o',str(ROOT/(name+'.'+ext))],check=True)
def table(name,rows,fill=LIGHT):
    return '<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="7" COLOR="'+TEAL+'" BGCOLOR="white"><TR><TD BGCOLOR="'+fill+'"><B>'+escape(name)+'</B></TD></TR>'+''.join('<TR><TD ALIGN="LEFT">'+escape(r)+'</TD></TR>' for r in rows)+'</TABLE>>'

dot('01_use_case','Courses, Students & Groups | Use cases',r'''
rankdir=LR;
actor [shape=plaintext,label="«actor»\nInstructor"]; admin [shape=plaintext,label="«actor»\nAdmin"];
student [shape=plaintext,label="«actor»\nStudent"]; exams [shape=plaintext,label="«external module»\nExams / Attempts\n(integration pending)"];
manager [shape=plaintext,label="«actor»\nAuthorized manager"];
actor -> manager [arrowhead=empty]; admin -> manager [arrowhead=empty];
subgraph cluster_system { label="Courses, Students & Groups module"; color="#07738F"; style=rounded;
node [shape=ellipse,fillcolor="#E8F5F6"];
list [label="List / view authorized\ncourses"]; create [label="Create / update course"]; del [label="Delete course\nif no assessments"]; enroll [label="Enroll / list / remove\ncourse students"]; groups [label="Create / list / update / delete\ncourse groups"]; assign [label="Assign / move / unassign\nenrolled student"]; eligibility [label="Check exam eligibility\n(service implemented)"];
{rank=same;list;create;del;enroll;groups;assign;eligibility;}
}
manager -> {list create del enroll groups assign} [dir=none];
student -> list [dir=none]; exams -> eligibility [style=dashed,dir=none];
note [shape=note,label="Managers: owner instructor or admin\nCreate: instructorId from authenticated user\nStudent: enrolled courses only\nExam eligibility: course + target group",fillcolor="#FFF0C9"];
assign -> note [style=dotted,dir=none];
''')
erd = {
 'u':('User',['PK id : Int','email : String UNIQUE','fullName : String','passwordHash : String','role : UserRole','isActive : Boolean','createdAt, updatedAt : DateTime']),
 'c':('Course',['PK id : Int','code : String UNIQUE','title : String','description : String?','FK instructorId : Int','createdAt, updatedAt : DateTime']),
 'g':('Group',['PK id : Int','FK courseId : Int','name : String','description : String?','createdAt, updatedAt : DateTime','UQ(courseId, name)','UQ(id, courseId)','UQ(courseId, LOWER(BTRIM(name))) *']),
 'en':('Enrollment',['PK id : Int','FK courseId : Int','FK studentId : Int','FK groupId : Int?','enrolledAt : DateTime','UQ(courseId, studentId)','FK(groupId, courseId) -> Group(id, courseId)']),
 'e':('Exam (boundary: selected fields)',['PK id : Int','FK courseId : Int','FK groupId : Int?','title : String','status : ExamStatus','FK(groupId, courseId) -> Group(id, courseId)']),
 'q':('Question (boundary)', ['PK id : Int','FK courseId : Int','FK createdById : Int']),
 'a':('Attempt (boundary)', ['PK id : Int','FK examId : Int','FK studentId : Int'])
}
body='rankdir=TB; node [shape=plain];\n'+'\n'.join(f'{k} [label={table(v[0],v[1],GOLD if k in ("e","q","a") else LIGHT)}];' for k,v in erd.items())+r'''
u -> c [label="1 : 0..* instructor"];
u -> en [label="1 : 0..* student"];
c -> g [label="1 : 0..*"];
c -> en [label="1 : 0..*"];
g -> en [label="0..1 : 0..*\nRESTRICT",penwidth=2];
c -> e [label="1 : 0..*"];
g -> e [label="0..1 : 0..*\nRESTRICT",penwidth=2];
c -> q [label="1 : 0..*"];
e -> a [label="1 : 0..*"];
u -> q [label="1 : 0..* author",style=dashed,constraint=false];
u -> a [label="1 : 0..* student",style=dashed,constraint=false];
{rank=same;g;q;}
{rank=same;en;e;}
n [shape=note,style=filled,fillcolor="#FFF0C9",label="* SQL expression index; not expressed as a Prisma field.\n? = nullable; UQ = unique. Group references require the same course.\nExam groupId NULL means all enrolled students.\nAssessment entities are shown only as module boundaries."];
a -> n [style=dotted,dir=none];
'''
dot('02_erd','Courses, Students & Groups | Implemented ERD',body)
dot('03_architecture','Courses, Students & Groups | Clean architecture',r'''
rankdir=TB;
subgraph cluster_front {label="Frontend | React + TypeScript"; color="#07738F"; style=rounded;
pages [label="CoursesPage / CourseDetailPage\nCourseFormModal"]; panels [label="CourseStudentsPanel\nCourseGroupsPanel / GroupFormModal"]; api [label="coursesApi / groupsApi\nshared apiRequest",fillcolor="#E8F5F6"]; pages -> panels; {pages panels} -> api;}
subgraph cluster_back {label="Backend | NestJS"; color="#07738F"; style=rounded;
p [label="Presentation\nCoursesController / GroupsController\nJWT + Roles guards, DTOs, PositiveIntPipe"];
app [label="Application\nCourse / Enrollment / Group use cases\nExamEligibilityService",fillcolor="#E8F5F6"];
d [label="Domain\nCourse, Enrollment, Group\nCourseRepository, EnrollmentRepository, GroupRepository",fillcolor="#E8F5F6"];
infra [label="Infrastructure\nPrisma repositories + PrismaService"];
di [label="AppModule\nDI binds repository tokens",shape=component];
p -> app; app -> d [label="depends on contracts"];
infra -> d [label="implements",style=dashed,arrowhead=empty];
di -> app [style=dotted]; di -> infra [style=dotted];}
db [shape=cylinder,label="PostgreSQL\nConstraints + transactions"];
other [label="Exams / Attempts module\nFuture caller of eligibility service",style="rounded,filled,dashed",fillcolor="#FFF0C9"];
api -> p [label="REST / JSON + JWT"];
infra -> db [label="Prisma ORM"];
other -> app [label="integration pending",style=dashed];

''')
dot('04_activity_enroll','Students | Activity — enroll student',r'''
rankdir=TB;
start [shape=circle,label="",width=.23,height=.23,fixedsize=true,fillcolor="#07738F"]; stop [shape=doublecircle,label="",width=.28,height=.28,fixedsize=true,fillcolor="#07738F"];
form [label="Select course and enter student email"]; valid [shape=diamond,label="Authenticated, valid DTO,\nmanager role?",fillcolor="#E8F5F6"]; owned [shape=diamond,label="Course exists and\nowner or admin?",fillcolor="#E8F5F6"];
lookup [label="Normalize email; find user"]; eligible [shape=diamond,label="Existing active\nSTUDENT account?",fillcolor="#E8F5F6"]; dup [shape=diamond,label="Already enrolled?",fillcolor="#E8F5F6"];
insert [label="Insert Enrollment\n(groupId = NULL, unique course/student)"]; constraint [shape=diamond,label="Unique conflict?",fillcolor="#E8F5F6"]; ok [label="201 Created; return enrolled student DTO\nrefresh student and group data",fillcolor="#E8F5F6"];
bad [label="400 / 401 / 403",fillcolor="#FDEBEC"]; no [label="404 missing / 403 forbidden",fillcolor="#FDEBEC"]; invalid [label="404 missing / 400 invalid account",fillcolor="#FDEBEC"]; conflict [label="409 duplicate enrollment",fillcolor="#FDEBEC"];
start -> form -> valid; valid -> owned [label="yes"]; valid -> bad [label="no"]; owned -> lookup [label="yes"]; owned -> no [label="no"]; lookup -> eligible; eligible -> dup [label="yes"]; eligible -> invalid [label="no"]; dup -> conflict [label="yes"]; dup -> insert [label="no"]; insert -> constraint; constraint -> conflict [label="yes"]; constraint -> ok [label="no"]; {bad no invalid conflict ok} -> stop;
''')
dot('07_state_course','Courses | Lifecycle — implemented (conceptual)',r'''
rankdir=LR;
start [shape=circle,label="",width=.24,height=.24,fixedsize=true,fillcolor="#07738F"];
active [label="Existing course\n(no status field)",fillcolor="#E8F5F6"];
gone [label="Deleted\nrecord removed",fillcolor="#FDEBEC"];
stop [shape=doublecircle,label="",width=.30,height=.30,fixedsize=true,fillcolor="#07738F"];
start -> active [label="create"];
active -> active [label="edit / manage enrollments and groups\nOR delete rejected (409): assessments exist"];
active -> gone [label="authorized atomic deletion\nno exams / questions / attempts"];
gone -> stop;
note [shape=note,label="Conceptual lifecycle, not a Course.status enum.\nNo archive or restore implementation.\nDeletion is not reversible through this module.",fillcolor="#FFF0C9"];
active -> note [style=dotted,dir=none];
''')
# Class diagram: selected public methods and concrete wiring, not every member.
cls = {
 'p':('CoursesController',['create / list / getOne / update / remove','enrollStudent / listStudents / unenrollStudent','assignStudentGroup']),
 'pg':('GroupsController',['create / list / update / remove']),
 'uc':('Course use cases',['CreateCourseUseCase.execute()','ListCoursesUseCase.execute()','GetCourseUseCase.execute()','UpdateCourseUseCase.execute()','DeleteCourseUseCase.execute()']),
 'ue':('Enrollment use cases',['EnrollStudentUseCase.execute()','ListCourseStudentsUseCase.execute()','UnenrollStudentUseCase.execute()','AssignStudentGroupUseCase.execute()']),
 'ug':('Group use cases',['CreateGroupUseCase.execute()','ListCourseGroupsUseCase.execute()','UpdateGroupUseCase.execute()','DeleteGroupUseCase.execute()']),
 'es':('ExamEligibilityService',['checkEligibility(input)','assertEligible(input)']),
 'cr':('«interface» CourseRepository',['findById / findByCode / findAll','findByInstructor / findByStudent','countAssessmentDependencies','create / update / delete','deleteIfNoAssessments']),
 'er':('«interface» EnrollmentRepository',['findByCourseAndStudent','listStudentsByCourse','enroll / assignGroup / unenroll']),
 'gr':('«interface» GroupRepository',['findById / findByCourseAndId','findByCourseAndName / listByCourse','countDependencies','create / update / delete']),
 'ur':('«interface» UserRepository',['findByEmail (selected method)']),
 'pc':('PrismaCourseRepository',['implements CourseRepository']),
 'pe':('PrismaEnrollmentRepository',['implements EnrollmentRepository']),
 'pgr':('PrismaGroupRepository',['implements GroupRepository']),
 'c':('Course',['id, code, title, description?','instructorId, createdAt, updatedAt','isOwnedBy(userId): boolean']),
 'e':('Enrollment',['id, courseId, studentId','groupId: number | null, enrolledAt']),
 'g':('Group',['id, courseId, name, description?','createdAt, updatedAt','belongsToCourse(courseId): boolean'])
}
body='rankdir=TB; node[shape=plain];\n'+'\n'.join(f'{k} [label={table(v[0],v[1],GOLD if k in ("es","ur") else LIGHT)}];' for k,v in cls.items())+r'''
{rank=same;p;pg;} {rank=same;uc;ue;ug;es;} {rank=same;cr;er;gr;ur;} {rank=same;pc;pe;pgr;} {rank=same;c;e;g;}
p -> {uc ue}; pg -> ug;
uc -> cr [style=dashed]; ue -> {cr er gr ur} [style=dashed]; ug -> {cr gr} [style=dashed]; es -> {er gr} [style=dashed];
pc -> cr [style=dashed,arrowhead=empty,constraint=false]; pe -> er [style=dashed,arrowhead=empty,constraint=false]; pgr -> gr [style=dashed,arrowhead=empty,constraint=false];
cr -> pc [style=invis]; er -> pe [style=invis]; gr -> pgr [style=invis];
pc -> c [label="maps"]; pe -> e [label="maps"]; pgr -> g [label="maps"];
c -> g [label="1 : 0..*",dir=none,constraint=false]; c -> e [label="1 : 0..*",dir=none,constraint=false]; g -> e [label="0..1 : 0..*",dir=none,constraint=false];
'''
dot('08_class','Courses, Students & Groups | Class / interface overview',body)
dot('11_activity_eligibility','Exam eligibility | Activity — reusable service',r'''
rankdir=TB;
start [shape=circle,label="",width=.23,height=.23,fixedsize=true,fillcolor="#07738F"]; stop [shape=doublecircle,label="",width=.28,height=.28,fixedsize=true,fillcolor="#07738F"];
input [label="Receive courseId, studentId, examGroupId\nfrom future Exams integration",fillcolor="#FFF0C9"];
all [shape=diamond,label="examGroupId\nis NULL?",fillcolor="#E8F5F6"];
valid [shape=diamond,label="Positive integer and group\nexists in same course?",fillcolor="#E8F5F6"];
en [shape=diamond,label="Enrollment exists\nfor course + student?",fillcolor="#E8F5F6"];
match [shape=diamond,label="All-course exam OR\nstudent group matches?",fillcolor="#E8F5F6"];
bad1 [label="GROUP_MISMATCH",fillcolor="#FDEBEC"]; bad2 [label="NOT_ENROLLED",fillcolor="#FDEBEC"]; bad3 [label="WRONG_GROUP",fillcolor="#FDEBEC"]; ok [label="ELIGIBLE",fillcolor="#E8F5F6"];
reject [label="checkEligibility: eligible=false\nassertEligible: throws 403",fillcolor="#FDEBEC"];
accept [label="checkEligibility: eligible=true\nassertEligible: returns Enrollment",fillcolor="#E8F5F6"];
start -> input -> all; all -> en [label="yes"]; all -> valid [label="no"]; valid -> en [label="yes"]; valid -> bad1 [label="no"]; en -> match [label="yes"]; en -> bad2 [label="no"]; match -> ok [label="yes"]; match -> bad3 [label="no"]; {bad1 bad2 bad3} -> reject; ok -> accept; {reject accept} -> stop;
n [shape=note,label="Exam status, time, attempts, account checks\nbelong to the Exams / Auth modules.",fillcolor="#FFF0C9"]; accept -> n [dir=none,style=dotted];
''')

# Sequence diagrams: use editable JSON and render both PNG and SVG; matching PlantUML text generated.
# Each entry is [sender, receiver, message, kind]. note entries use sender/receiver span.
def seq(name,title,participants,steps):
    data={'title':title,'participants':participants,'steps':steps}
    (ROOT/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2))
    render_sequence(data,ROOT/name)
    lines=['@startuml','skinparam backgroundColor #F7FBFE','skinparam ArrowColor #07738F','skinparam shadowing false','title '+title]
    for i,p in enumerate(participants):
        typ='actor' if i==0 and 'Manager' in p else ('database' if 'PostgreSQL' in p else 'participant')
        lines.append(f'{typ} "{p.replace(chr(10),chr(92)+"n")}" as P{i}')
    for a,b,msg,k in steps:
        if k=='note': lines.append(f'note over P{a},P{b}\n{msg}\nend note')
        else: lines.append(f'P{a} {"-->" if k=="return" else "->"} P{b} : {msg}')
    lines.append('@enduml')
    (ROOT/(name+'.puml')).write_text('\n'.join(lines)+'\n')
def render_sequence(data,path):
    ps=data['participants']; steps=data['steps']; n=len(ps); spacing=3.25
    xs=[1.65+i*spacing for i in range(n)]
    heights=[.92 if s[3]=='note' else (.78 if len(s[2])>55 else .62) for s in steps]
    h=sum(heights)+2.9; w=max(12.4, n*spacing)
    fig, ax=plt.subplots(figsize=(w*.82,h*.72),facecolor=BG)
    ax.set_xlim(0,w); ax.set_ylim(h,0); ax.axis('off')
    ax.text(w/2,.35,data['title'],fontsize=20,color=NAVY,ha='center',va='center',weight='bold')
    for x,p in zip(xs,ps):
        ax.add_patch(FancyBboxPatch((x-1.25,.85),2.5,.77,boxstyle='round,pad=.06,rounding_size=.09',fc=LIGHT,ec=TEAL,lw=1.3))
        ax.text(x,1.23,p,ha='center',va='center',fontsize=10,color=NAVY,weight='bold')
        ax.plot([x,x],[1.65,h-.35],ls='--',lw=.8,color='#87A9B6')
    y=1.89
    for (a,b,msg,k),ht in zip(steps,heights):
        ya=y+ht*.68
        if k=='note':
            left=min(xs[a],xs[b])-.97; right=max(xs[a],xs[b])+.97
            ax.add_patch(FancyBboxPatch((left,y+.06),right-left,ht-.12,boxstyle='round,pad=.025',fc=GOLD,ec='#C5A251',lw=1,zorder=3))
            ax.text((left+right)/2,y+ht/2,msg,fontsize=10.4,ha='center',va='center',color=NAVY,zorder=4)
        elif a==b:
            x=xs[a]; ax.plot([x,x+.66,x+.66],[ya-.15,ya-.15,ya+.17],color=TEAL,lw=1.3)
            ax.annotate('',xy=(x,ya+.17),xytext=(x+.66,ya+.17),arrowprops=dict(arrowstyle='->',color=TEAL,lw=1.3))
            ax.text(x+.11,y+.03,msg,ha='left',va='top',fontsize=10,color=NAVY)
        else:
            x1,x2=xs[a],xs[b]
            ax.annotate('',xy=(x2,ya),xytext=(x1,ya),arrowprops=dict(arrowstyle='->',color=TEAL,lw=1.25,linestyle='--' if k=='return' else '-'))
            cap=max(28,int(abs(x2-x1)*13))
            label='\n'.join(textwrap.wrap(msg,width=cap,break_long_words=False))
            ax.text((x1+x2)/2,ya-.06,label,ha='center',va='bottom',fontsize=10,color=NAVY,bbox=dict(fc=BG,ec='none',pad=1))
        y+=ht
    fig.subplots_adjust(left=.015,right=.985,top=.99,bottom=.01)
    for ext in ('png','svg'): fig.savefig(str(path)+'.'+ext,dpi=150,facecolor=BG)
    plt.close(fig)

seq('05_sequence_course','Courses | Sequence — create course',
['Manager','React\nCourseFormModal','CoursesController\n+ guards','CreateCourse\nUseCase','CourseRepository','PostgreSQL'],[
[0,1,'Enter code, title, description','call'],[1,2,'POST /api/courses + JWT','call'],
[1,3,'Stop on invalid DTO / authentication / role: 400 / 401 / 403.','note'],
[2,3,'execute(body, instructorId = user.sub)','call'],
[3,3,'Validate / normalize fields','call'],
[3,4,'findByCode(normalized code)','call'],[4,5,'SELECT Course by code','call'],[5,4,'Existing course or none','return'],[4,3,'Course or null','return'],
[2,5,'If code exists: 409 (stop).','note'],
[3,4,'create(normalized data)','call'],[4,5,'INSERT Course (unique code)','call'],
[3,5,'Concurrent duplicate: unique violation -> 409 (stop).','note'],
[5,4,'Saved record','return'],[4,3,'Course entity','return'],[3,2,'Course','return'],[2,1,'201 Created','return'],[1,0,'Refresh list / show success','return']])
seq('06_sequence_enroll','Students | Sequence — enroll student',
['Manager','React\nStudentsPanel','CoursesController\n+ guards','EnrollStudent\nUseCase','Repositories\nCourse / User /\nEnrollment','PostgreSQL'],[
[0,1,'Enter registered student email','call'],[1,2,'POST /api/courses/:id/students + JWT','call'],[2,3,'execute(courseId, email, actorId, role)','call'],[3,4,'courses.findById(courseId)','call'],[4,5,'SELECT Course','call'],[5,4,'Course or none','return'],[4,3,'Course or null','return'],[2,5,'Stop on 404 (missing course), 403 (not owner/admin), or guard/DTO rejection.','note'],
[3,4,'users.findByEmail(normalized email)','call'],[4,5,'SELECT User','call'],[5,4,'User or none','return'],[4,3,'User or null','return'],[2,5,'Stop on 404 missing account; 400 if not active or not STUDENT.','note'],
[3,4,'enrollments.findByCourseAndStudent','call'],[4,5,'SELECT Enrollment by unique pair','call'],[5,4,'Enrollment or none','return'],[4,3,'Enrollment or null','return'],[3,5,'If already enrolled: 409 (stop).','note'],
[3,4,'enroll(courseId, studentId)','call'],[4,5,'INSERT Enrollment (groupId NULL)','call'],[3,5,'Concurrent duplicate: unique violation -> 409 (stop).','note'],[5,4,'Enrollment','return'],[4,3,'Enrollment entity','return'],[3,2,'EnrolledStudent DTO','return'],[2,1,'201 Created','return'],[1,0,'Refresh management data','return']])
seq('09_sequence_assign_group','Groups | Sequence — assign, move or unassign',
['Manager','React\nStudentsPanel','CoursesController\n+ guards','AssignStudentGroup\nUseCase','Repositories\nCourse / Group /\nEnrollment','PostgreSQL'],[
[0,1,'Choose group or “no group”','call'],[1,2,'PATCH /api/courses/:id/students/:studentId/group','call'],[2,3,'execute(courseId, studentId, groupId, actor)','call'],[3,4,'courses.findById(courseId)','call'],[4,5,'SELECT Course','call'],[5,4,'Course or none','return'],[4,3,'Course or null','return'],[2,5,'Stop: 403 unauthorized; 404 missing course.','note'],[3,4,'enrollments.findByCourseAndStudent','call'],[4,5,'SELECT Enrollment by unique pair','call'],[5,4,'Enrollment or none','return'],[4,3,'Enrollment or null','return'],[3,5,'Enrollment missing: 404 (stop).','note'],[3,5,'Only if groupId is not NULL: resolve group and check belongsToCourse.','note'],[3,4,'groups.findById(groupId) [non-null only]','call'],[4,5,'SELECT Group [non-null only]','call'],[5,4,'Group record or none','return'],[4,3,'Group or null','return'],[3,5,'Non-null group: 404 if missing; 400 if from another course. NULL skips lookup.','note'],[3,4,'assignGroup(courseId, studentId, groupId)','call'],[4,5,'UPDATE Enrollment.groupId (composite FK)','call'],[3,5,'Constraint rejection: 400; enrollment deleted concurrently: 404.','note'],[5,4,'Updated record','return'],[4,3,'Enrollment entity','return'],[3,2,'AssignedStudentGroup DTO','return'],[2,1,'200 OK','return'],[1,0,'Refresh students and group counts','return']])
seq('10_sequence_delete_course','Courses | Sequence — atomic course deletion',
['Manager','React\nCourses UI','CoursesController\n+ guards','DeleteCourse\nUseCase','PrismaCourse\nRepository','PostgreSQL'],[
[0,1,'Confirm deletion','call'],[1,2,'DELETE /api/courses/:id + JWT','call'],[2,3,'execute(courseId, userId, role)','call'],[3,4,'findById(courseId)','call'],[4,5,'SELECT Course','call'],[5,4,'Course or none','return'],[4,3,'Course entity or null','return'],[2,5,'Stop on 404 missing course or 403 not owner/admin; guard/DTO errors also stop.','note'],[3,4,'deleteIfNoAssessments(courseId)','call'],[4,5,'BEGIN transaction (ReadCommitted)','call'],[4,5,'SELECT id FROM Course ... FOR UPDATE','call'],[5,4,'Locked row or none','return'],[3,5,'If row absent: rollback and return 404.','note'],[4,5,'Count exams, questions and attempts','call'],[5,4,'Dependency counts','return'],[3,5,'If any count > 0: ROLLBACK, return 409. Otherwise continue.','note'],[4,5,'DELETE Course in same transaction','call'],[4,5,'COMMIT','call'],[3,5,'FK conflict: rollback and 409; missing record: 404.','note'],[4,3,'Success (void)','return'],[3,2,'Success','return'],[2,1,'204 No Content','return'],[1,0,'Return to refreshed course list','return']])
