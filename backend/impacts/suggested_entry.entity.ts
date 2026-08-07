import { generateToken } from '@backend/common/generateToken';
import { GithubPull } from '@backend/github/github_pull.entity';
import { ChatCompletion } from '@backend/openai/chat_completion.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { IChatCompletion } from '@shared/completions';
import { IGithubPull } from '@shared/github';
import {
  ISuggestedEntry,
  SuggestedEntryState,
  SuggestedEntryToken,
  SuggestedEntryType,
} from '@shared/impacts';
import { IOrganization, IUser, OrganizationToken } from '@shared/types';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class SuggestedEntry implements ISuggestedEntry {
  @PrimaryColumn()
  token: SuggestedEntryToken;

  @Column({ nullable: true })
  organizationToken?: OrganizationToken;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_suggested_entry_organizationtoken',
  })
  organization?: IOrganization;

  @Column({ nullable: true })
  title?: string;

  @Column({ nullable: true })
  date?: Date;

  @Column({ default: SuggestedEntryType.USER })
  type: SuggestedEntryType;

  @Column({ default: SuggestedEntryState.READY })
  state: SuggestedEntryState;

  @Column({
    nullable: true,
  })
  description?: string;

  @ManyToOne(() => User)
  user: IUser;

  @ManyToOne(() => User)
  suggestor?: IUser;

  @ManyToMany(() => User)
  @JoinTable()
  collaborators: IUser[];

  @ManyToMany(() => GithubPull)
  @JoinTable()
  githubPulls: IGithubPull[];

  @OneToOne(() => ChatCompletion)
  @JoinColumn()
  @Exclude()
  chatCompletion?: IChatCompletion;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<SuggestedEntryToken>('se_');
}
