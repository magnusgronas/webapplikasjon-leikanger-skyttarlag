"use client";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { GroupCard } from "./GroupCard";
import { GroupFormDialog } from "./GroupFormDialog";
import { EditGroupBasicDialog } from "./EditGroupBasicDialog";
import { ScheduleFormDialog } from "./ScheduleFormDialog";
import { useTrainingGroups } from "./useTrainingGroups";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminLoading } from "@/components/admin/AdminLoading";
import AdminPageTitle from "@/app/admin/AdminPageTitle";

export default function TrainingGroupsPage() {
    const {
        groups,
        lanes,
        loading: groupsLoading,
        isGroupSheetOpen,
        setIsGroupSheetOpen,
        isBasicEditOpen,
        setIsBasicEditOpen,
        editingGroup,
        setEditingGroup,
        isScheduleSheetOpen,
        setIsScheduleSheetOpen,
        newSchedule,
        setNewSchedule,
        foundMembers,
        memSearch,
        setMemSearch,
        isSearching,
        onSearchMembers,
        handleSaveGroup,
        handleDeleteGroup,
        handleAddMember,
        handleRemoveMember,
        handleAddSchedule,
        handleDeleteSchedule,
        setActiveGroupId,
    } = useTrainingGroups();

    if (groupsLoading) return <AdminLoading />;

    return (
        <AdminGuard>
            <div className="max-w-5xl mx-auto p-8 md:p-10 lg:p-12 space-y-4">
                <div className="flex justify-between items-center">
                    <AdminPageTitle title="Treningsgrupper" />
                    <Button
                        className="hidden md:flex"
                        onClick={() => {
                            setEditingGroup({});
                            setIsGroupSheetOpen(true);
                        }}
                    >
                        <Plus className="h-4 w-4" /> Ny gruppe
                    </Button>
                </div>
                <div className="text-muted-foreground">Opprett og rediger treningsgrupper</div>
                <Button
                    className="md:hidden"
                    onClick={() => {
                        setEditingGroup({});
                        setIsGroupSheetOpen(true);
                    }}
                >
                    <Plus className="h-4 w-4" /> Ny gruppe
                </Button>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {groups.map((group) => (
                        <GroupCard
                            key={group.id}
                            group={group}
                            onEdit={(g) => {
                                setEditingGroup(g);
                                setIsBasicEditOpen(true);
                            }}
                            onDelete={handleDeleteGroup}
                            onRemoveMember={handleRemoveMember}
                            onAddMember={handleAddMember}
                            onDeleteSchedule={handleDeleteSchedule}
                            onOpenScheduleAdd={(id) => {
                                setActiveGroupId(id);
                                setIsScheduleSheetOpen(true);
                            }}
                            foundMembers={foundMembers}
                            onSearchMembers={setMemSearch}
                            searchQuery={memSearch}
                            isSearching={isSearching}
                        />
                    ))}
                </div>

                <GroupFormDialog
                    open={isGroupSheetOpen}
                    onOpenChange={setIsGroupSheetOpen}
                    editingGroup={editingGroup}
                    setEditingGroup={setEditingGroup}
                    onSave={handleSaveGroup}
                    lanes={lanes}
                    onSearchMembers={onSearchMembers}
                />

                <EditGroupBasicDialog
                    open={isBasicEditOpen}
                    onOpenChange={setIsBasicEditOpen}
                    group={editingGroup}
                    onSave={handleSaveGroup}
                />

                <ScheduleFormDialog
                    open={isScheduleSheetOpen}
                    onOpenChange={setIsScheduleSheetOpen}
                    lanes={lanes}
                    newSchedule={newSchedule}
                    setNewSchedule={setNewSchedule}
                    onSave={handleAddSchedule}
                />
            </div>
        </AdminGuard>
    );
}
