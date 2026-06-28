import React from 'react'
import { ActionModal, ForcePasswordChangeModal } from '../shared/SharedUi'
import { AuthIntro } from './AuthIntro'
import { RoleLoginForm } from './AuthScreens'

export function StaffAuthPage({
  actionModal,
  forcePasswordError,
  forcePasswordForm,
  loading,
  role,
  roleLoginForm,
  session,
  view,
  onBack,
  onCloseActionModal,
  onForcePasswordChange,
  onForcePasswordSubmit,
  onRoleFormChange,
  onRoleLogin,
}) {
  return (
    <main className="login-page staff-login-page">
      <AuthIntro view={view} />

      <section className="right-panel">
        <RoleLoginForm
          role={role}
          form={roleLoginForm}
          loading={loading}
          onBack={onBack}
          onChange={onRoleFormChange}
          onSubmit={onRoleLogin}
        />
      </section>
      {actionModal && (
        <ActionModal
          modal={actionModal}
          onClose={onCloseActionModal}
        />
      )}
      {role === 'technician' && session?.forcePasswordChange && (
        <ForcePasswordChangeModal
          error={forcePasswordError}
          form={forcePasswordForm}
          loading={loading}
          onChange={onForcePasswordChange}
          onSubmit={onForcePasswordSubmit}
        />
      )}
    </main>
  )
}
